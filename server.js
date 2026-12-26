'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');
const dbMod = require('./db');

const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = dbMod.UPLOADS_DIR;
const MAX_JSON_BYTES = 8 * 1024 * 1024; // 8 MB (supports base64 image evidence up to ~5 MB raw)
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB raw image limit
const SESSION_COOKIE = 'fixcampus_sid';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// In-memory session store (no external Redis/DB table needed — keeps DB strictly at 5 tables!)
const sessions = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Critical']);
const VALID_STATUSES = new Set(['Pending', 'In Progress', 'Resolved', 'Rejected']);
const VALID_IMAGE_TYPES = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/webp', '.webp'],
]);

// Allowed workflow state transitions (prevents invalid backward/nonsensical jumps)
const STATUS_TRANSITIONS = {
  Pending: new Set(['Pending', 'In Progress', 'Resolved', 'Rejected']),
  'In Progress': new Set(['In Progress', 'Resolved', 'Rejected', 'Pending']),
  Resolved: new Set(['Resolved', 'In Progress']), // allow reopen if issue recurs
  Rejected: new Set(['Rejected', 'Pending']),
};

function parseCookies(header) {
  const result = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function getSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE];
  if (!sid) return null;
  const entry = sessions.get(sid);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(sid);
    return null;
  }
  return { sid, ...entry };
}

function createSession(res, user) {
  const sid = crypto.randomBytes(24).toString('hex');
  sessions.set(sid, {
    userId: user.id,
    role: user.role,
    reg_no: user.reg_no,
    full_name: user.full_name,
    email: user.email,
    department: user.department,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  );
  return sid;
}

function destroySession(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE];
  if (sid) sessions.delete(sid);
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        reject(Object.assign(new Error('Request payload too large (max 8 MB).'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (total === 0) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        reject(Object.assign(new Error('Malformed JSON request body.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function saveBase64Image(imageDataUrl) {
  if (!imageDataUrl) return null;
  if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:')) {
    throw Object.assign(new Error('Invalid image format. Please upload a PNG, JPG, or WEBP photo.'), { statusCode: 400 });
  }
  const match = imageDataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw Object.assign(new Error('Unsupported image type. Allowed formats: PNG, JPG, WEBP.'), { statusCode: 400 });
  }
  const mime = match[1];
  const ext = VALID_IMAGE_TYPES.get(mime);
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw Object.assign(new Error('Image size must be between 1 byte and 5 MB.'), { statusCode: 400 });
  }
  const filename = `evidence_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/${filename}`;
}

function nextTicketCode(db) {
  const year = new Date().getFullYear();
  const row = db
    .prepare("SELECT ticket_code FROM complaints WHERE ticket_code LIKE ? ORDER BY id DESC LIMIT 1")
    .get(`CUI-${year}-%`);
  let seq = 1;
  if (row && row.ticket_code) {
    const parts = row.ticket_code.split('-');
    const n = parseInt(parts[2], 10);
    if (!Number.isNaN(n)) seq = n + 1;
  }
  return `CUI-${year}-${String(seq).padStart(4, '0')}`;
}

function sanitizeCsvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function requireAuth(req, res, requiredRole = null) {
  const session = getSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Authentication required. Please sign in.' });
    return null;
  }
  if (requiredRole && session.role !== requiredRole) {
    sendJson(res, 403, { error: 'Forbidden: you do not have permission for this resource.' });
    return null;
  }
  return session;
}

function formatComplaintRow(row) {
  if (!row) return null;
  return { ...row };
}

function getComplaintById(db, id) {
  return db
    .prepare(`
      SELECT
        c.*,
        u.full_name AS student_name,
        u.reg_no AS student_reg_no,
        u.email AS student_email,
        u.department AS student_department,
        cat.name AS category_name,
        cat.color_hex AS category_color,
        cat.icon_key AS category_icon,
        cat.default_sla_hours AS category_sla_hours,
        loc.building AS building,
        loc.floor AS floor,
        loc.room_code AS room_code,
        loc.location_type AS location_type
      FROM complaints c
      JOIN users u ON u.id = c.student_id
      JOIN categories cat ON cat.id = c.category_id
      JOIN locations loc ON loc.id = c.location_id
      WHERE c.id = ?
    `)
    .get(id);
}

function buildSummaryReport(db) {
  const totals = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN priority = 'Critical' AND status IN ('Pending', 'In Progress') THEN 1 ELSE 0 END) AS active_critical
      FROM complaints
    `)
    .get();

  const avgRow = db
    .prepare(`
      SELECT ROUND(AVG((julianday(resolved_at) - julianday(created_at)) * 24.0), 1) AS avg_hours
      FROM complaints
      WHERE status = 'Resolved' AND resolved_at IS NOT NULL
    `)
    .get();

  const byCategory = db
    .prepare(`
      SELECT
        cat.id, cat.name, cat.color_hex, cat.default_sla_hours,
        COUNT(c.id) AS total,
        SUM(CASE WHEN c.status = 'Pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN c.status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN c.status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
      FROM categories cat
      LEFT JOIN complaints c ON c.category_id = cat.id
      GROUP BY cat.id
      ORDER BY total DESC, cat.name ASC
    `)
    .all();

  const byBuilding = db
    .prepare(`
      SELECT
        loc.building,
        COUNT(c.id) AS total,
        SUM(CASE WHEN c.status IN ('Pending', 'In Progress') THEN 1 ELSE 0 END) AS open_count,
        SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_count
      FROM locations loc
      LEFT JOIN complaints c ON c.location_id = loc.id
      GROUP BY loc.building
      ORDER BY total DESC, loc.building ASC
    `)
    .all();

  const byPriority = db
    .prepare(`
      SELECT priority, COUNT(*) AS count
      FROM complaints
      GROUP BY priority
    `)
    .all();

  const recentTrend = db
    .prepare(`
      SELECT date(created_at) AS day, COUNT(*) AS count
      FROM complaints
      WHERE created_at >= datetime('now', 'localtime', '-14 days')
      GROUP BY date(created_at)
      ORDER BY day ASC
    `)
    .all();

  const totalNum = Number(totals.total || 0);
  const resolvedNum = Number(totals.resolved || 0);
  const resolutionRate = totalNum > 0 ? Math.round((resolvedNum / totalNum) * 100) : 0;

  return {
    generated_at: new Date().toISOString(),
    totals: {
      total: totalNum,
      pending: Number(totals.pending || 0),
      in_progress: Number(totals.in_progress || 0),
      resolved: resolvedNum,
      rejected: Number(totals.rejected || 0),
      active_critical: Number(totals.active_critical || 0),
      resolution_rate: resolutionRate,
      avg_resolution_hours: avgRow && avgRow.avg_hours !== null ? Number(avgRow.avg_hours) : 0,
    },
    by_category: byCategory.map((r) => ({
      ...r,
      total: Number(r.total || 0),
      pending: Number(r.pending || 0),
      in_progress: Number(r.in_progress || 0),
      resolved: Number(r.resolved || 0),
      rejected: Number(r.rejected || 0),
    })),
    by_building: byBuilding.map((r) => ({
      ...r,
      total: Number(r.total || 0),
      open_count: Number(r.open_count || 0),
      resolved_count: Number(r.resolved_count || 0),
    })),
    by_priority: byPriority.map((r) => ({ priority: r.priority, count: Number(r.count || 0) })),
    recent_trend: recentTrend.map((r) => ({ day: r.day, count: Number(r.count || 0) })),
  };
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(content);
  });
}

async function handleApi(req, res, url) {
  const db = dbMod.getDb();
  const pathname = url.pathname;
  const method = req.method;

  // Health & Meta (public system compliance badge info)
  if (method === 'GET' && pathname === '/api/health') {
    const tables = dbMod.getTableNames();
    return sendJson(res, 200, {
      status: 'ok',
      app: 'FixCampus — CUI Sahiwal',
      database: 'SQLite 3 (local embedded)',
      table_count: tables.length,
      tables,
    });
  }

  // ---- AUTH ----
  if (method === 'POST' && pathname === '/api/auth/register') {
    const body = await readJsonBody(req);
    const fullName = String(body.full_name || '').trim();
    const regNo = String(body.reg_no || '').trim().toUpperCase();
    const email = String(body.email || '').trim().toLowerCase();
    const department = String(body.department || '').trim();
    const password = String(body.password || '');

    if (!fullName || !regNo || !email || !department || !password) {
      return sendJson(res, 400, { error: 'All registration fields are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendJson(res, 400, { error: 'Please provide a valid university email address.' });
    }
    if (password.length < 6) {
      return sendJson(res, 400, { error: 'Password must be at least 6 characters long.' });
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ? OR reg_no = ?').get(email, regNo);
    if (exists) {
      return sendJson(res, 409, { error: 'An account with this email or registration number already exists.' });
    }

    // Strict Limitation #4: Self-registration always assigns 'student' role only.
    const info = db
      .prepare(`
        INSERT INTO users (reg_no, full_name, email, password_hash, role, department)
        VALUES (?, ?, ?, ?, 'student', ?)
      `)
      .run(regNo, fullName, email, dbMod.hashPassword(password), department);

    const user = db
      .prepare('SELECT id, reg_no, full_name, email, role, department, created_at FROM users WHERE id = ?')
      .get(info.lastInsertRowid);

    createSession(res, user);
    return sendJson(res, 201, { user });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const identifier = String(body.identifier || body.email || '').trim();
    const password = String(body.password || '');

    if (!identifier || !password) {
      return sendJson(res, 400, { error: 'Email / Reg. No. and password are required.' });
    }

    const user = db
      .prepare('SELECT * FROM users WHERE lower(email) = lower(?) OR upper(reg_no) = upper(?)')
      .get(identifier, identifier);

    if (!user || !dbMod.verifyPassword(password, user.password_hash)) {
      return sendJson(res, 401, { error: 'Invalid credentials. Please check your email/reg no. and password.' });
    }

    createSession(res, user);
    return sendJson(res, 200, {
      user: {
        id: user.id,
        reg_no: user.reg_no,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        department: user.department,
        created_at: user.created_at,
      },
    });
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    destroySession(req, res);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const session = getSession(req);
    if (!session) return sendJson(res, 200, { user: null });
    return sendJson(res, 200, {
      user: {
        id: session.userId,
        reg_no: session.reg_no,
        full_name: session.full_name,
        email: session.email,
        role: session.role,
        department: session.department,
      },
    });
  }

  // ---- LOOKUP METADATA (Categories & Locations) ----
  if (method === 'GET' && pathname === '/api/meta') {
    const session = requireAuth(req, res);
    if (!session) return;
    const categories = db.prepare('SELECT * FROM categories ORDER BY id ASC').all();
    const locations = db.prepare('SELECT * FROM locations ORDER BY building ASC, room_code ASC').all();
    return sendJson(res, 200, { categories, locations });
  }

  // ---- COMPLAINTS (Module 1: Student Submission/Tracking & Module 2: Admin Operations) ----
  if (method === 'GET' && pathname === '/api/complaints') {
    const session = requireAuth(req, res);
    if (!session) return;

    const where = [];
    const params = [];

    if (session.role === 'student') {
      where.push('c.student_id = ?');
      params.push(session.userId);
    }

    const status = url.searchParams.get('status');
    if (status && VALID_STATUSES.has(status)) {
      where.push('c.status = ?');
      params.push(status);
    }

    const priority = url.searchParams.get('priority');
    if (priority && VALID_PRIORITIES.has(priority)) {
      where.push('c.priority = ?');
      params.push(priority);
    }

    const categoryId = parseInt(url.searchParams.get('category_id') || '', 10);
    if (!Number.isNaN(categoryId) && categoryId > 0) {
      where.push('c.category_id = ?');
      params.push(categoryId);
    }

    const building = (url.searchParams.get('building') || '').trim();
    if (building) {
      where.push('loc.building = ?');
      params.push(building);
    }

    const q = (url.searchParams.get('q') || '').trim();
    if (q) {
      const like = `%${q}%`;
      where.push('(c.ticket_code LIKE ? OR c.title LIKE ? OR c.description LIKE ? OR loc.room_code LIKE ? OR u.full_name LIKE ? OR u.reg_no LIKE ?)');
      params.push(like, like, like, like, like, like);
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = db
      .prepare(`
        SELECT
          c.*,
          u.full_name AS student_name,
          u.reg_no AS student_reg_no,
          u.department AS student_department,
          cat.name AS category_name,
          cat.color_hex AS category_color,
          cat.icon_key AS category_icon,
          cat.default_sla_hours AS category_sla_hours,
          loc.building AS building,
          loc.floor AS floor,
          loc.room_code AS room_code,
          loc.location_type AS location_type
        FROM complaints c
        JOIN users u ON u.id = c.student_id
        JOIN categories cat ON cat.id = c.category_id
        JOIN locations loc ON loc.id = c.location_id
        ${whereClause}
        ORDER BY
          CASE c.priority WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END ASC,
          c.id DESC
      `)
      .all(...params);

    return sendJson(res, 200, { complaints: rows.map(formatComplaintRow) });
  }

  if (method === 'POST' && pathname === '/api/complaints') {
    const session = requireAuth(req, res, 'student');
    if (!session) return;

    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const categoryId = parseInt(body.category_id, 10);
    const locationId = parseInt(body.location_id, 10);
    const priority = String(body.priority || 'Medium').trim();

    if (!title || title.length < 5) {
      return sendJson(res, 400, { error: 'Complaint title is required (minimum 5 characters).' });
    }
    if (!description || description.length < 10) {
      return sendJson(res, 400, { error: 'Please provide a clear description (minimum 10 characters).' });
    }
    if (Number.isNaN(categoryId) || !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
      return sendJson(res, 400, { error: 'Please select a valid facility category.' });
    }
    if (Number.isNaN(locationId) || !db.prepare('SELECT id FROM locations WHERE id = ?').get(locationId)) {
      return sendJson(res, 400, { error: 'Please select a valid campus room/location.' });
    }
    if (!VALID_PRIORITIES.has(priority)) {
      return sendJson(res, 400, { error: 'Invalid priority selected.' });
    }

    // Additional Feature #1: Optional local photo evidence upload
    let attachmentPath = null;
    if (body.attachment_data) {
      attachmentPath = saveBase64Image(body.attachment_data);
    }

    const ticketCode = nextTicketCode(db);
    const nowRes = db
      .prepare(`
        INSERT INTO complaints (
          ticket_code, student_id, category_id, location_id, title, description,
          priority, status, attachment_path
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
      `)
      .run(ticketCode, session.userId, categoryId, locationId, title, description, priority, attachmentPath);

    const complaintId = Number(nowRes.lastInsertRowid);

    db.prepare(`
      INSERT INTO complaint_logs (complaint_id, changed_by, old_status, new_status, note)
      VALUES (?, ?, NULL, 'Pending', ?)
    `).run(complaintId, session.userId, 'Complaint submitted by student via FixCampus portal.');

    return sendJson(res, 201, { complaint: getComplaintById(db, complaintId) });
  }

  const detailMatch = pathname.match(/^\/api\/complaints\/(\d+)$/);
  if (detailMatch && method === 'GET') {
    const session = requireAuth(req, res);
    if (!session) return;
    const id = parseInt(detailMatch[1], 10);
    const complaint = getComplaintById(db, id);
    if (!complaint) return sendJson(res, 404, { error: 'Complaint not found.' });
    if (session.role === 'student' && complaint.student_id !== session.userId) {
      return sendJson(res, 403, { error: 'Forbidden: you can only view your own complaints.' });
    }

    const logs = db
      .prepare(`
        SELECT l.*, u.full_name AS actor_name, u.role AS actor_role
        FROM complaint_logs l
        JOIN users u ON u.id = l.changed_by
        WHERE l.complaint_id = ?
        ORDER BY l.id ASC
      `)
      .all(id);

    return sendJson(res, 200, { complaint, logs });
  }

  const statusMatch = pathname.match(/^\/api\/complaints\/(\d+)\/status$/);
  if (statusMatch && method === 'PATCH') {
    const session = requireAuth(req, res, 'admin');
    if (!session) return;
    const id = parseInt(statusMatch[1], 10);
    const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id);
    if (!existing) return sendJson(res, 404, { error: 'Complaint not found.' });

    const body = await readJsonBody(req);
    const newStatus = String(body.status || existing.status).trim();
    const remarks = body.admin_remarks !== undefined ? String(body.admin_remarks).trim() : (existing.admin_remarks || '');
    const assignedTo = body.assigned_to !== undefined ? String(body.assigned_to).trim() : (existing.assigned_to || '');
    const note = String(body.note || remarks || `Status updated to ${newStatus}.`).trim();
    const newPriority = body.priority ? String(body.priority).trim() : existing.priority;

    if (!VALID_STATUSES.has(newStatus)) {
      return sendJson(res, 400, { error: 'Invalid status. Allowed: Pending, In Progress, Resolved, Rejected.' });
    }
    if (!VALID_PRIORITIES.has(newPriority)) {
      return sendJson(res, 400, { error: 'Invalid priority value.' });
    }
    if (!STATUS_TRANSITIONS[existing.status]?.has(newStatus)) {
      return sendJson(res, 400, { error: `Invalid transition from ${existing.status} to ${newStatus}.` });
    }

    const resolvedAtSql = newStatus === 'Resolved'
      ? "COALESCE(resolved_at, datetime('now', 'localtime'))"
      : newStatus === 'Pending' || newStatus === 'In Progress'
        ? 'NULL'
        : 'resolved_at';

    db.prepare(`
      UPDATE complaints
      SET status = ?,
          priority = ?,
          admin_remarks = ?,
          assigned_to = ?,
          updated_at = datetime('now', 'localtime'),
          resolved_at = ${resolvedAtSql}
      WHERE id = ?
    `).run(newStatus, newPriority, remarks || null, assignedTo || null, id);

    db.prepare(`
      INSERT INTO complaint_logs (complaint_id, changed_by, old_status, new_status, note)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, session.userId, existing.status, newStatus, note);

    const logs = db
      .prepare(`
        SELECT l.*, u.full_name AS actor_name, u.role AS actor_role
        FROM complaint_logs l
        JOIN users u ON u.id = l.changed_by
        WHERE l.complaint_id = ?
        ORDER BY l.id ASC
      `)
      .all(id);

    return sendJson(res, 200, { complaint: getComplaintById(db, id), logs });
  }

  // ---- MODULE 3: REPORTING & SUMMARY ANALYTICS ----
  if (method === 'GET' && pathname === '/api/reports/summary') {
    const session = requireAuth(req, res, 'admin');
    if (!session) return;
    return sendJson(res, 200, buildSummaryReport(db));
  }

  // Student personal overview KPIs
  if (method === 'GET' && pathname === '/api/reports/my-summary') {
    const session = requireAuth(req, res, 'student');
    if (!session) return;
    const stats = db
      .prepare(`
        SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
          SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
        FROM complaints
        WHERE student_id = ?
      `)
      .get(session.userId);
    return sendJson(res, 200, {
      total: Number(stats.total || 0),
      pending: Number(stats.pending || 0),
      in_progress: Number(stats.in_progress || 0),
      resolved: Number(stats.resolved || 0),
      rejected: Number(stats.rejected || 0),
    });
  }

  // Additional Feature #2: CSV Export (Admin only)
  if (method === 'GET' && pathname === '/api/reports/export.csv') {
    const session = requireAuth(req, res, 'admin');
    if (!session) return;

    const rows = db
      .prepare(`
        SELECT
          c.ticket_code, c.title, cat.name AS category, loc.building, loc.room_code,
          c.priority, c.status, u.reg_no AS student_reg_no, u.full_name AS student_name,
          c.assigned_to, c.admin_remarks, c.created_at, c.updated_at, c.resolved_at
        FROM complaints c
        JOIN users u ON u.id = c.student_id
        JOIN categories cat ON cat.id = c.category_id
        JOIN locations loc ON loc.id = c.location_id
        ORDER BY c.id DESC
      `)
      .all();

    const headers = [
      'Ticket Code', 'Title', 'Category', 'Building', 'Room',
      'Priority', 'Status', 'Student Reg No', 'Student Name',
      'Assigned To', 'Admin Remarks', 'Created At', 'Updated At', 'Resolved At',
    ];
    const lines = [headers.map(sanitizeCsvCell).join(',')];
    for (const r of rows) {
      lines.push([
        r.ticket_code, r.title, r.category, r.building, r.room_code,
        r.priority, r.status, r.student_reg_no, r.student_name,
        r.assigned_to, r.admin_remarks, r.created_at, r.updated_at, r.resolved_at,
      ].map(sanitizeCsvCell).join(','));
    }

    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="fixcampus_summary_${new Date().toISOString().slice(0, 10)}.csv"`,
      'X-Content-Type-Options': 'nosniff',
    });
    return res.end(lines.join('\r\n'));
  }

  return sendJson(res, 404, { error: `API endpoint not found: ${method} ${pathname}` });
}

function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
        return;
      }

      if (url.pathname.startsWith('/uploads/')) {
        const safeName = path.basename(decodeURIComponent(url.pathname));
        const target = path.join(UPLOADS_DIR, safeName);
        if (!target.startsWith(UPLOADS_DIR)) {
          res.writeHead(403);
          return res.end('Forbidden');
        }
        return serveStaticFile(res, target);
      }

      // Static frontend files
      const reqPath = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
      const safePath = path.normalize(reqPath).replace(/^(\.\.(\/|\\|$))+/, '');
      let filePath = path.join(PUBLIC_DIR, safePath);

      if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        return res.end('Forbidden');
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        return serveStaticFile(res, filePath);
      }

      // SPA fallback to index.html
      return serveStaticFile(res, path.join(PUBLIC_DIR, 'index.html'));
    } catch (err) {
      const code = err && err.statusCode ? err.statusCode : 500;
      console.error('[FixCampus Server Error]', err);
      if (!res.headersSent) {
        sendJson(res, code, { error: err.message || 'Internal server error.' });
      }
    }
  });
}

if (require.main === module) {
  dbMod.initDatabase();
  const PORT = parseInt(process.env.PORT || '3000', 10);
  const server = createServer();
  server.listen(PORT, '127.0.0.1', () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════════════════════╗');
    console.log('  ║   FixCampus — CUI Sahiwal Facility Operations Desk      ║');
    console.log(`  ║   Running offline at:  http://localhost:${PORT}             ║`);
    console.log('  ║   Database: SQLite 3 (5 Tables) | Zero External APIs    ║');
    console.log('  ╠══════════════════════════════════════════════════════════╣');
    console.log('  ║   Admin Demo:   admin@cuisahiwal.edu.pk / Admin@123     ║');
    console.log('  ║   Student Demo: ayesha.fa23@cuisahiwal.edu.pk /         ║');
    console.log('  ║                 Student@123                             ║');
    console.log('  ╚══════════════════════════════════════════════════════════╝');
    console.log('');
  });
}

module.exports = { createServer };
