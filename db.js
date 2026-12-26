'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DB_DIR = path.join(__dirname, 'database');
const DB_PATH = path.join(DB_DIR, 'campus_fix.db');
const SQL_EXPORT_PATH = path.join(DB_DIR, 'campus_fix_export.sql');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

let dbInstance = null;

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function ensureDirectories() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getDb() {
  if (!dbInstance) {
    ensureDirectories();
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec('PRAGMA foreign_keys = ON;');
    dbInstance.exec('PRAGMA journal_mode = WAL;');
  }
  return dbInstance;
}

/**
 * STRICT COMPLIANCE WITH LIMITATION #5: EXACTLY 5 DATABASE TABLES
 * 1. users
 * 2. categories
 * 3. locations
 * 4. complaints
 * 5. complaint_logs
 */
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reg_no TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'admin')),
  department TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  default_sla_hours INTEGER NOT NULL DEFAULT 24,
  icon_key TEXT NOT NULL,
  color_hex TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  building TEXT NOT NULL,
  floor TEXT NOT NULL,
  room_code TEXT NOT NULL UNIQUE,
  location_type TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_code TEXT NOT NULL UNIQUE,
  student_id INTEGER NOT NULL,
  category_id INTEGER NOT NULL,
  location_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Resolved', 'Rejected')),
  attachment_path TEXT,
  admin_remarks TEXT,
  assigned_to TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  resolved_at TEXT,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS complaint_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL,
  changed_by INTEGER NOT NULL,
  old_status TEXT,
  new_status TEXT NOT NULL CHECK (new_status IN ('Pending', 'In Progress', 'Resolved', 'Rejected')),
  note TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
  FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_complaints_student ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category_id);
CREATE INDEX IF NOT EXISTS idx_logs_complaint ON complaint_logs(complaint_id);
`;

function isoHoursAgo(hours) {
  const d = new Date(Date.now() - hours * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function seedDatabase(db) {
  const existingUsers = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  if (existingUsers.cnt > 0) return;

  // 1. Seed Users (EXACTLY 2 roles: 'admin' and 'student')
  const insertUser = db.prepare(`
    INSERT INTO users (reg_no, full_name, email, password_hash, role, department, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const adminId = insertUser.run(
    'CUI-ADMIN-01',
    'Engr. Salman Tariq',
    'admin@cuisahiwal.edu.pk',
    hashPassword('Admin@123'),
    'admin',
    'Estate & Facilities Directorate',
    isoHoursAgo(240)
  ).lastInsertRowid;

  const student1Id = insertUser.run(
    'FA23-BSE-014',
    'Ayesha Siddique',
    'ayesha.fa23@cuisahiwal.edu.pk',
    hashPassword('Student@123'),
    'student',
    'Software Engineering',
    isoHoursAgo(220)
  ).lastInsertRowid;

  const student2Id = insertUser.run(
    'FA23-BSE-042',
    'Muhammad Hamza',
    'hamza.fa23@cuisahiwal.edu.pk',
    hashPassword('Student@123'),
    'student',
    'Software Engineering',
    isoHoursAgo(210)
  ).lastInsertRowid;

  const student3Id = insertUser.run(
    'FA23-BCS-019',
    'Zainab Fatima',
    'zainab.fa23@cuisahiwal.edu.pk',
    hashPassword('Student@123'),
    'student',
    'Computer Science',
    isoHoursAgo(200)
  ).lastInsertRowid;

  // 2. Seed Categories (Core university facility types specified in prompt)
  const insertCategory = db.prepare(`
    INSERT INTO categories (name, description, default_sla_hours, icon_key, color_hex)
    VALUES (?, ?, ?, ?, ?)
  `);

  const categories = [
    ['Classrooms', 'Projectors, whiteboards, AC/ventilation, podiums & acoustic fixtures', 24, 'classroom', '#2563EB'],
    ['Laboratories', 'Workstations, lab monitors, UPS backup, software setups & peripherals', 12, 'lab', '#7C3AED'],
    ['Furniture', 'Student desks, ergonomic chairs, doors, windows & cabinet hinges', 48, 'furniture', '#B45309'],
    ['Electricity', 'Power sockets, lighting panels, fans, circuit breakers & generator feed', 6, 'electricity', '#DC2626'],
    ['Internet Connectivity', 'Campus Wi-Fi access points, Ethernet ports, LAN switches & latency', 8, 'internet', '#0891B2'],
  ];

  const catIds = {};
  for (const c of categories) {
    catIds[c[0]] = Number(insertCategory.run(...c).lastInsertRowid);
  }

  // 3. Seed Locations (Realistic CUI Sahiwal blocks)
  const insertLocation = db.prepare(`
    INSERT INTO locations (building, floor, room_code, location_type)
    VALUES (?, ?, ?, ?)
  `);

  const locations = [
    ['Academic Block A', 'Ground Floor', 'A-101', 'Lecture Hall'],
    ['Academic Block A', '1st Floor', 'A-204', 'Classroom'],
    ['Academic Block A', '2nd Floor', 'A-305', 'Seminar Room'],
    ['Academic Block B', 'Ground Floor', 'B-108', 'Classroom'],
    ['Academic Block B', '1st Floor', 'B-212', 'Lecture Hall'],
    ['CS & SE Block C', 'Ground Floor', 'LAB-01', 'Computer Lab'],
    ['CS & SE Block C', '1st Floor', 'LAB-04', 'Software Eng. Lab'],
    ['CS & SE Block C', '1st Floor', 'LAB-06', 'Networks Lab'],
    ['Central Library', 'Ground Floor', 'LIB-R1', 'Reading Hall'],
    ['Main Auditorium', 'Ground Floor', 'AUD-01', 'Auditorium'],
  ];

  const locIds = {};
  for (const l of locations) {
    locIds[l[2]] = Number(insertLocation.run(...l).lastInsertRowid);
  }

  // 4. Seed Realistic Complaints + 5. Audit Logs
  const insertComplaint = db.prepare(`
    INSERT INTO complaints (
      ticket_code, student_id, category_id, location_id, title, description,
      priority, status, attachment_path, admin_remarks, assigned_to,
      created_at, updated_at, resolved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLog = db.prepare(`
    INSERT INTO complaint_logs (complaint_id, changed_by, old_status, new_status, note, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const sampleComplaints = [
    {
      code: 'CUI-2026-0001',
      student: student1Id,
      cat: 'Classrooms',
      loc: 'A-204',
      title: 'HDMI projector flickering during SPM lecture',
      desc: 'The ceiling-mounted Epson projector in A-204 keeps cutting to a blank blue screen every 3–4 minutes. Replacing or securing the HDMI cable may fix it.',
      priority: 'High',
      status: 'Resolved',
      remarks: 'Replaced damaged 10m HDMI conduit cable and verified signal stability with lecture laptop.',
      assigned: 'AV Tech Team — Kashif M.',
      createdH: 148,
      updatedH: 120,
      resolvedH: 120,
      logs: [
        [student1Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 148],
        [adminId, 'Pending', 'In Progress', 'Assigned to AV Tech Team (Kashif M.). Inspection scheduled before afternoon shift.', 136],
        [adminId, 'In Progress', 'Resolved', 'Replaced damaged HDMI cable and ran 20-minute projection test. Issue resolved.', 120],
      ],
    },
    {
      code: 'CUI-2026-0002',
      student: student2Id,
      cat: 'Laboratories',
      loc: 'LAB-04',
      title: 'Five workstations failing to boot past BIOS',
      desc: 'Systems #12 through #16 along the north wall in Software Engineering Lab 04 show no bootable device error after the power outage on Tuesday.',
      priority: 'Critical',
      status: 'In Progress',
      remarks: 'Lab assistant confirmed CMOS reset on 2 units; SSD imaging underway for remaining 3 machines.',
      assigned: 'IT Lab Support — Bilal A.',
      createdH: 96,
      updatedH: 18,
      resolvedH: null,
      logs: [
        [student2Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 96],
        [adminId, 'Pending', 'In Progress', 'Marked Critical. Dispatched IT Lab Support to inspect power surge damage.', 82],
        [adminId, 'In Progress', 'In Progress', 'PC-12 & PC-13 restored; re-imaging PC-14, PC-15, and PC-16.', 18],
      ],
    },
    {
      code: 'CUI-2026-0003',
      student: student3Id,
      cat: 'Internet Connectivity',
      loc: 'LIB-R1',
      title: 'Eduroam Wi-Fi drops constantly in Reading Hall',
      desc: 'Students near the east windows cannot maintain an eduroam session for more than 2 minutes. Access point LED is blinking amber.',
      priority: 'High',
      status: 'Pending',
      remarks: null,
      assigned: null,
      createdH: 22,
      updatedH: 22,
      resolvedH: null,
      logs: [
        [student3Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 22],
      ],
    },
    {
      code: 'CUI-2026-0004',
      student: student1Id,
      cat: 'Electricity',
      loc: 'B-108',
      title: 'Front row wall sockets have no power supply',
      desc: 'Three universal sockets along the instructor podium wall stopped working. Students cannot charge laptops during 3-hour lab-combined sessions.',
      priority: 'High',
      status: 'In Progress',
      remarks: 'Electrician traced tripped 20A sub-breaker inside corridor DB panel. Replacement breaker requested.',
      assigned: 'Electrical Wing — Usman R.',
      createdH: 64,
      updatedH: 10,
      resolvedH: null,
      logs: [
        [student1Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 64],
        [adminId, 'Pending', 'In Progress', 'Electrical Wing dispatched with multimeter to isolate affected branch circuit.', 42],
      ],
    },
    {
      code: 'CUI-2026-0005',
      student: student2Id,
      cat: 'Furniture',
      loc: 'A-101',
      title: 'Six broken tablet-arm chairs in back rows',
      desc: 'Hinges on the writing tablets of 6 chairs in the last two rows of Lecture Hall A-101 are loose or detached, creating a safety hazard.',
      priority: 'Medium',
      status: 'Resolved',
      remarks: 'Welding team repaired 4 hinges and replaced 2 damaged tablet arms from estate inventory.',
      assigned: 'Carpentry & Estate — Tariq N.',
      createdH: 190,
      updatedH: 140,
      resolvedH: 140,
      logs: [
        [student2Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 190],
        [adminId, 'Pending', 'In Progress', 'Chairs tagged for safety removal and routed to maintenance workshop.', 172],
        [adminId, 'In Progress', 'Resolved', 'All 6 repaired chairs returned and verified stable.', 140],
      ],
    },
    {
      code: 'CUI-2026-0006',
      student: student3Id,
      cat: 'Laboratories',
      loc: 'LAB-06',
      title: 'Cisco switch rack cooling fan unusually loud',
      desc: 'The rack-mounted fan in Networks Lab 06 produces a grinding noise and intermittent overheating warning lights during afternoon sessions.',
      priority: 'Medium',
      status: 'Pending',
      remarks: null,
      assigned: null,
      createdH: 14,
      updatedH: 14,
      resolvedH: null,
      logs: [
        [student3Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 14],
      ],
    },
    {
      code: 'CUI-2026-0007',
      student: student1Id,
      cat: 'Electricity',
      loc: 'AUD-01',
      title: 'Two overhead aisle spotlights flickering',
      desc: 'Stage-left aisle ceiling lights flicker continuously during seminars and orientations.',
      priority: 'Low',
      status: 'Resolved',
      remarks: 'Replaced two LED driver ballasts during morning maintenance window.',
      assigned: 'Electrical Wing — Usman R.',
      createdH: 132,
      updatedH: 98,
      resolvedH: 98,
      logs: [
        [student1Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 132],
        [adminId, 'Pending', 'In Progress', 'Scheduled with auditorium caretaker for scaffolding access.', 115],
        [adminId, 'In Progress', 'Resolved', 'LED drivers replaced; aisle illumination verified.', 98],
      ],
    },
    {
      code: 'CUI-2026-0008',
      student: student2Id,
      cat: 'Classrooms',
      loc: 'B-212',
      title: 'Split AC remote missing & unit stuck on 28°C',
      desc: 'Air conditioning unit near the rear row cannot be adjusted because the remote is missing from the podium drawer.',
      priority: 'Low',
      status: 'Rejected',
      remarks: 'Duplicate ticket: AC remote already issued to B-212CR Representative under ticket CUI-2026-0000.',
      assigned: 'Estate Desk',
      createdH: 110,
      updatedH: 90,
      resolvedH: 90,
      logs: [
        [student2Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 110],
        [adminId, 'Pending', 'Rejected', 'Verified duplicate; replacement remote already delivered to class representative.', 90],
      ],
    },
    {
      code: 'CUI-2026-0009',
      student: student1Id,
      cat: 'Internet Connectivity',
      loc: 'LAB-01',
      title: 'Ethernet drops on Row C desktops',
      desc: 'Eight desktops on Row C show "Unidentified Network" after patch panel maintenance.',
      priority: 'High',
      status: 'Resolved',
      remarks: 'Re-terminated VLAN trunk ports 17–24 on switch B1-SW2.',
      assigned: 'Network Operations — Saad H.',
      createdH: 86,
      updatedH: 60,
      resolvedH: 60,
      logs: [
        [student1Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 86],
        [adminId, 'Pending', 'In Progress', 'Network team checking patch panel mapping for Row C.', 74],
        [adminId, 'In Progress', 'Resolved', 'VLAN assignment corrected; all 8 PCs online at 1 Gbps.', 60],
      ],
    },
    {
      code: 'CUI-2026-0010',
      student: student3Id,
      cat: 'Furniture',
      loc: 'A-305',
      title: 'Seminar room door closer leaks hydraulic fluid',
      desc: 'The entrance door to A-305 slams shut loudly because the overhead hydraulic closer has lost pressure.',
      priority: 'Medium',
      status: 'Pending',
      remarks: null,
      assigned: null,
      createdH: 6,
      updatedH: 6,
      resolvedH: null,
      logs: [
        [student3Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 6],
      ],
    },
    {
      code: 'CUI-2026-0011',
      student: student2Id,
      cat: 'Classrooms',
      loc: 'A-204',
      title: 'Whiteboard surface ghosting badly near center',
      desc: 'Permanent residue remains on the center whiteboard making UML diagrams hard to read from the back rows.',
      priority: 'Low',
      status: 'Resolved',
      remarks: 'Deep-cleaned with industrial board conditioner and replaced marker tray.',
      assigned: 'Janitorial Supervisor',
      createdH: 165,
      updatedH: 148,
      resolvedH: 148,
      logs: [
        [student2Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 165],
        [adminId, 'Pending', 'Resolved', 'Board restored and stocked with fresh dry-erase markers.', 148],
      ],
    },
    {
      code: 'CUI-2026-0012',
      student: student1Id,
      cat: 'Electricity',
      loc: 'LAB-04',
      title: 'UPS backup alarm beeping continuously',
      desc: 'The central UPS cabinet near the exit beeps every 10 seconds indicating weak battery bank voltage.',
      priority: 'Critical',
      status: 'Pending',
      remarks: null,
      assigned: null,
      createdH: 3,
      updatedH: 3,
      resolvedH: null,
      logs: [
        [student1Id, null, 'Pending', 'Complaint submitted by student via FixCampus portal.', 3],
      ],
    },
  ];

  for (const item of sampleComplaints) {
    const cid = insertComplaint.run(
      item.code,
      item.student,
      catIds[item.cat],
      locIds[item.loc],
      item.title,
      item.desc,
      item.priority,
      item.status,
      null,
      item.remarks,
      item.assigned,
      isoHoursAgo(item.createdH),
      isoHoursAgo(item.updatedH),
      item.resolvedH !== null ? isoHoursAgo(item.resolvedH) : null
    ).lastInsertRowid;

    for (const [changedBy, oldS, newS, note, h] of item.logs) {
      insertLog.run(cid, changedBy, oldS, newS, note, isoHoursAgo(h));
    }
  }
}

function sqlEscape(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
}

function exportSqlDump(targetPath = SQL_EXPORT_PATH) {
  ensureDirectories();
  const db = getDb();
  const tables = ['users', 'categories', 'locations', 'complaints', 'complaint_logs'];
  const lines = [
    '-- ============================================================================',
    '-- FixCampus — Campus Complaint and Maintenance Management System',
    '-- COMSATS University Islamabad, Sahiwal Campus (CSE-494 SPM Final-term 2026)',
    `-- SQLite Database Export generated at: ${new Date().toISOString()}`,
    '-- Strictly 5 tables | Single database engine: SQLite 3',
    '-- ============================================================================',
    '',
    'PRAGMA foreign_keys = OFF;',
    '',
    SCHEMA_SQL.trim(),
    '',
  ];

  for (const table of tables) {
    lines.push(`-- Data for table: ${table}`);
    lines.push(`DELETE FROM ${table};`);
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    for (const row of rows) {
      const cols = Object.keys(row);
      const vals = cols.map((c) => sqlEscape(row[c]));
      lines.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')});`);
    }
    lines.push('');
  }

  lines.push('PRAGMA foreign_keys = ON;');
  lines.push('');

  fs.writeFileSync(targetPath, lines.join('\n'), 'utf8');
  return targetPath;
}

function initDatabase({ reset = false } = {}) {
  ensureDirectories();
  if (reset) {
    if (dbInstance) {
      dbInstance.close();
      dbInstance = null;
    }
    for (const suffix of ['', '-wal', '-shm']) {
      const f = DB_PATH + suffix;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }
  const db = getDb();
  db.exec(SCHEMA_SQL);
  seedDatabase(db);
  exportSqlDump();
  return db;
}

function getTableNames() {
  const db = getDb();
  return db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .all()
    .map((r) => r.name);
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  DB_PATH,
  SQL_EXPORT_PATH,
  UPLOADS_DIR,
  getDb,
  initDatabase,
  closeDb,
  hashPassword,
  verifyPassword,
  exportSqlDump,
  getTableNames,
};
