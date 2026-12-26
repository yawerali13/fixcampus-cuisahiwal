'use strict';

/* ============================================================================
   FixCampus — CUI Sahiwal Campus Facility Operations & Complaint Desk
   100% Offline Single-Page Application (Zero External APIs / Zero CDNs)
   ============================================================================ */

const state = {
  user: null,
  authTab: 'login',
  view: 'student-home', // student-home | student-submit | admin-queue | admin-reports
  categories: [],
  locations: [],
  complaints: [],
  mySummary: null,
  adminSummary: null,
  filters: {
    status: '',
    priority: '',
    category_id: '',
    building: '',
    q: '',
  },
  preselectCategoryId: null,
  uploadedImageData: null,
  uploadedImageName: null,
};

// ---------------- Crisp Inline SVG Icons ----------------
const ICONS = {
  logo: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L3 7v10l9 5 9-5V7l-9-5z"/><path d="M12 22V12"/><path d="M21 7l-9 5-9-5"/><circle cx="12" cy="12" r="2.2" fill="#fff"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-6"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  download: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>`,
  printer: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  check: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`,
  inbox: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  classroom: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`,
  lab: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M6 8h4M6 12h7"/></svg>`,
  furniture: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 11h20v6H2z"/><path d="M5 17v3M19 17v3"/></svg>`,
  electricity: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  internet: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="#fff"/></svg>`,
};

// ---------------- Utility Helpers ----------------
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusBadge(status) {
  const cls =
    status === 'Pending' ? 'badge-pending' :
    status === 'In Progress' ? 'badge-in-progress' :
    status === 'Resolved' ? 'badge-resolved' : 'badge-rejected';
  return `<span class="badge ${cls}">${esc(status)}</span>`;
}

function prioBadge(prio) {
  const cls = `prio-${String(prio || 'medium').toLowerCase()}`;
  return `<span class="prio-badge ${cls}">${esc(prio)}</span>`;
}

function formatDate(dt) {
  if (!dt) return '—';
  const normalized = String(dt).replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return esc(dt);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' • ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function initials(name) {
  return String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function toast(msg, type = 'info') {
  const box = document.getElementById('toast-container');
  if (!box) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(() => el.remove(), 220);
  }, 3400);
}

async function api(url, options = {}) {
  const opts = {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'same-origin',
  };
  if (options.body !== undefined) {
    opts.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, opts);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}

// ---------------- Data Loading ----------------
async function bootstrap() {
  try {
    const me = await api('/api/auth/me');
    if (me.user) {
      state.user = me.user;
      await loadWorkspaceData();
      state.view = state.user.role === 'admin' ? 'admin-queue' : 'student-home';
    }
  } catch (err) {
    console.error(err);
  }
  render();
}

async function loadWorkspaceData() {
  const meta = await api('/api/meta');
  state.categories = meta.categories;
  state.locations = meta.locations;
  await refreshActiveData();
}

async function refreshActiveData() {
  if (!state.user) return;
  const params = new URLSearchParams();
  if (state.filters.status) params.set('status', state.filters.status);
  if (state.filters.priority) params.set('priority', state.filters.priority);
  if (state.filters.category_id) params.set('category_id', state.filters.category_id);
  if (state.filters.building) params.set('building', state.filters.building);
  if (state.filters.q.trim()) params.set('q', state.filters.q.trim());

  const query = params.toString() ? `?${params.toString()}` : '';
  const listRes = await api(`/api/complaints${query}`);
  state.complaints = listRes.complaints || [];

  if (state.user.role === 'student') {
    state.mySummary = await api('/api/reports/my-summary');
  } else {
    state.adminSummary = await api('/api/reports/summary');
  }
}

// ---------------- Auth View ----------------
function renderAuth() {
  const isLogin = state.authTab === 'login';
  return `
    <div class="auth-page">
      <section class="auth-hero">
        <div class="brand-lockup">
          <div class="brand-mark">${ICONS.logo}</div>
          <div>
            <div class="brand-title">FixCampus</div>
            <div class="brand-sub">CUI Sahiwal • Estate &amp; Facilities</div>
          </div>
        </div>

        <div class="auth-hero-body">
          <div class="eyebrow-pill">
            <span class="eyebrow-dot"></span>
            CSE-494 Software Project Management • Fall 2026
          </div>
          <h1 class="auth-hero-title">
            Precision Maintenance for Every <span>Classroom &amp; Lab.</span>
          </h1>
          <p class="auth-hero-desc">
            A streamlined, offline-first campus operations portal connecting students and the
            Estate &amp; Facilities Directorate — from instant ticket intake to transparent
            resolution tracking and executive summary reporting.
          </p>
          <div class="hero-metrics">
            <div class="hero-metric-card">
              <div class="hero-metric-val">3 Modules</div>
              <div class="hero-metric-lbl">Intake • Admin • Reports</div>
            </div>
            <div class="hero-metric-card">
              <div class="hero-metric-val">5 Tables</div>
              <div class="hero-metric-lbl">Normalized SQLite 3</div>
            </div>
            <div class="hero-metric-card">
              <div class="hero-metric-val">100% Local</div>
              <div class="hero-metric-lbl">Zero External APIs</div>
            </div>
          </div>
        </div>

        <div class="auth-hero-footer">
          <span>COMSATS University Islamabad, Sahiwal Campus</span>
          <span>2 User Roles: Student &amp; Administrator</span>
        </div>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          <h2>${isLogin ? 'Welcome back' : 'Student Registration'}</h2>
          <p class="subtitle">
            ${isLogin
              ? 'Sign in with your university email or registration number.'
              : 'Create a student account to submit and track facility complaints.'}
          </p>

          <div class="auth-tabs" role="tablist">
            <button class="auth-tab ${isLogin ? 'active' : ''}" data-auth-tab="login">Sign In</button>
            <button class="auth-tab ${!isLogin ? 'active' : ''}" data-auth-tab="register">Register Student</button>
          </div>

          <div id="auth-error" class="form-error hidden"></div>

          ${isLogin ? `
            <form id="login-form">
              <div class="field">
                <label for="login-id">Email or Registration No.</label>
                <input class="input" id="login-id" type="text" placeholder="e.g. FA23-BSE-014 or admin@cuisahiwal.edu.pk" required autocomplete="username" />
              </div>
              <div class="field">
                <label for="login-pw">Password</label>
                <input class="input" id="login-pw" type="password" placeholder="Enter your password" required autocomplete="current-password" />
              </div>
              <button class="btn btn-primary btn-full" type="submit" id="login-submit">Sign In to FixCampus</button>
            </form>

            <div class="demo-box">
              <div class="demo-box-label">Quick Demo Access (Exam Evaluation)</div>
              <div class="demo-grid">
                <button type="button" class="demo-btn" data-demo-role="student">
                  <strong>Student Portal</strong>
                  <span>ayesha.fa23@…</span>
                </button>
                <button type="button" class="demo-btn" data-demo-role="admin">
                  <strong>Admin Command Desk</strong>
                  <span>admin@cuisahiwal…</span>
                </button>
              </div>
            </div>
          ` : `
            <form id="register-form">
              <div class="form-row">
                <div class="field">
                  <label for="reg-name">Full Name</label>
                  <input class="input" id="reg-name" type="text" placeholder="Ali Hassan" required />
                </div>
                <div class="field">
                  <label for="reg-no">Registration No.</label>
                  <input class="input" id="reg-no" type="text" placeholder="FA23-BSE-099" required />
                </div>
              </div>
              <div class="field">
                <label for="reg-email">University Email</label>
                <input class="input" id="reg-email" type="email" placeholder="ali.fa23@cuisahiwal.edu.pk" required />
              </div>
              <div class="form-row">
                <div class="field">
                  <label for="reg-dept">Department</label>
                  <select class="select" id="reg-dept" required>
                    <option value="Software Engineering">Software Engineering</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Electrical Engineering">Electrical Engineering</option>
                    <option value="Management Sciences">Management Sciences</option>
                    <option value="Mathematics">Mathematics</option>
                  </select>
                </div>
                <div class="field">
                  <label for="reg-pw">Password</label>
                  <input class="input" id="reg-pw" type="password" placeholder="Min. 6 chars" minlength="6" required />
                </div>
              </div>
              <button class="btn btn-primary btn-full" type="submit" id="reg-submit">Create Student Account</button>
            </form>
          `}
        </div>
      </section>
    </div>
  `;
}

// ---------------- Authenticated App Shell ----------------
function renderShell(contentHtml, pageTitle, breadcrumb, topActionsHtml = '') {
  const u = state.user;
  const isAdmin = u.role === 'admin';
  const criticalCount = isAdmin && state.adminSummary ? state.adminSummary.totals.active_critical : 0;
  const pendingCount = isAdmin && state.adminSummary
    ? state.adminSummary.totals.pending
    : (state.mySummary ? state.mySummary.pending : 0);

  return `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-mark sm">${ICONS.logo}</div>
          <div>
            <div class="brand-title">FixCampus</div>
            <div class="brand-sub">CUI Sahiwal Operations</div>
          </div>
        </div>

        <div class="nav-group-label">${isAdmin ? 'Admin Modules' : 'Student Portal'}</div>
        <nav class="nav-list">
          ${isAdmin ? `
            <button class="nav-item ${state.view === 'admin-queue' ? 'active' : ''}" data-nav="admin-queue">
              ${ICONS.list}
              <span>Complaints Queue</span>
              ${criticalCount > 0 ? `<span class="nav-badge danger">${criticalCount}!</span>` : `<span class="nav-badge">${pendingCount}</span>`}
            </button>
            <button class="nav-item ${state.view === 'admin-reports' ? 'active' : ''}" data-nav="admin-reports">
              ${ICONS.chart}
              <span>Summary &amp; Analytics</span>
            </button>
          ` : `
            <button class="nav-item ${state.view === 'student-home' ? 'active' : ''}" data-nav="student-home">
              ${ICONS.home}
              <span>My Complaints</span>
              <span class="nav-badge">${state.mySummary ? state.mySummary.total : 0}</span>
            </button>
            <button class="nav-item ${state.view === 'student-submit' ? 'active' : ''}" data-nav="student-submit">
              ${ICONS.plus}
              <span>Submit Complaint</span>
            </button>
          `}
        </nav>

        <div class="sidebar-compliance">
          <div class="sidebar-compliance-title">System Scope Compliance</div>
          <div class="sidebar-compliance-text">
            Single DB: <strong>SQLite 3</strong><br />
            Schema: <strong>5 Tables</strong> • <strong>2 Roles</strong><br />
            Mode: <strong>100% Offline Local</strong>
          </div>
        </div>

        <div class="sidebar-user">
          <div class="avatar">${esc(initials(u.full_name))}</div>
          <div class="user-meta">
            <div class="user-name">${esc(u.full_name)}</div>
            <div class="user-role">${isAdmin ? 'Administrator' : esc(u.reg_no)}</div>
          </div>
          <button class="icon-btn-dark" id="logout-btn" title="Sign out" aria-label="Sign out">
            ${ICONS.logout}
          </button>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-title-wrap">
            <div class="topbar-breadcrumb">${esc(breadcrumb)}</div>
            <h1>${esc(pageTitle)}</h1>
          </div>
          <div class="topbar-actions">${topActionsHtml}</div>
        </header>
        <main class="page-content">
          <div class="print-letterhead">
            <h2>COMSATS University Islamabad — Sahiwal Campus</h2>
            <p>FixCampus Facility Complaint &amp; Maintenance Summary Report • Generated: ${new Date().toLocaleString('en-GB')}</p>
          </div>
          ${contentHtml}
        </main>
      </div>
    </div>
  `;
}

// ---------------- Module 1: Student Home ----------------
function facilityMediaHtml(cat) {
  if (cat.icon_key === 'classroom') {
    return `<img src="/images/facility-classroom.jpg" alt="Smart Classroom" /><div class="facility-card-media-overlay"></div>`;
  }
  if (cat.icon_key === 'lab') {
    return `<img src="/images/facility-lab.jpg" alt="Computer Lab" /><div class="facility-card-media-overlay"></div>`;
  }
  const gradMap = {
    furniture: 'linear-gradient(135deg, #92400e 0%, #d97706 100%)',
    electricity: 'linear-gradient(135deg, #991b1b 0%, #dc2626 100%)',
    internet: 'linear-gradient(135deg, #155e75 0%, #0891b2 100%)',
  };
  return `<div style="position:absolute;inset:0;background:${gradMap[cat.icon_key] || '#1e3a5f'};display:flex;align-items:center;justify-content:center;">${ICONS[cat.icon_key] || ICONS.wrench}</div>`;
}

function renderStudentHome() {
  const s = state.mySummary || { total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0 };

  const content = `
    <section class="hero-banner">
      <div>
        <h2>Assalam-o-Alaikum, ${esc(state.user.full_name.split(' ')[0])}</h2>
        <p>Report damaged equipment, electrical faults, furniture hazards, or Wi-Fi drops anywhere on the Sahiwal campus and track maintenance progress in real time.</p>
      </div>
      <div class="hero-banner-stats">
        <div class="glass-stat">
          <div class="glass-stat-val">${s.total}</div>
          <div class="glass-stat-lbl">Total Filed</div>
        </div>
        <div class="glass-stat">
          <div class="glass-stat-val">${s.pending + s.in_progress}</div>
          <div class="glass-stat-lbl">Active</div>
        </div>
        <div class="glass-stat">
          <div class="glass-stat-val">${s.resolved}</div>
          <div class="glass-stat-lbl">Resolved</div>
        </div>
      </div>
    </section>

    <div class="section-head">
      <div>
        <h3>Quick Report by Facility</h3>
        <p>Select a category card to start a pre-tagged maintenance ticket immediately.</p>
      </div>
    </div>
    <div class="facility-showcase">
      ${state.categories.map((cat) => `
        <button class="facility-card" data-quick-cat="${cat.id}">
          <div class="facility-card-media">
            ${facilityMediaHtml(cat)}
            <span class="facility-card-sla">${cat.default_sla_hours}h SLA</span>
          </div>
          <div class="facility-card-body">
            <strong>${esc(cat.name)}</strong>
            <span>${esc(cat.description.split(',')[0])}</span>
          </div>
        </button>
      `).join('')}
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3>My Complaint History</h3>
          <p>Click any ticket row to inspect status updates, admin remarks, and audit timeline.</p>
        </div>
        <button class="btn btn-primary btn-sm" data-nav="student-submit">${ICONS.plus} New Complaint</button>
      </div>
      ${renderFilterBar(false)}
      ${renderComplaintsTable(false)}
    </div>
  `;

  return renderShell(
    content,
    'Student Complaint Portal',
    'Module 1 • Complaint Submission & Tracking',
    `<button class="btn btn-primary btn-sm" data-nav="student-submit">${ICONS.plus} Submit Complaint</button>`
  );
}

// ---------------- Module 1: Student Submit Form ----------------
function renderStudentSubmit() {
  const preCat = state.preselectCategoryId;
  const buildings = [...new Set(state.locations.map((l) => l.building))];

  const content = `
    <div class="submit-layout">
      <div class="card">
        <div class="card-header">
          <div>
            <h3>Register a Campus Maintenance Ticket</h3>
            <p>Fields marked with * are required. Ticket numbers are generated automatically.</p>
          </div>
        </div>
        <div class="card-body">
          <div id="submit-error" class="form-error hidden"></div>
          <form id="complaint-form">
            <div class="form-row">
              <div class="field">
                <label for="c-cat">Facility Category *</label>
                <select class="select" id="c-cat" required>
                  <option value="">— Select category —</option>
                  ${state.categories.map((c) => `
                    <option value="${c.id}" ${Number(preCat) === c.id ? 'selected' : ''}>
                      ${esc(c.name)} (SLA: ${c.default_sla_hours}h)
                    </option>
                  `).join('')}
                </select>
              </div>
              <div class="field">
                <label for="c-loc">Block &amp; Room Location *</label>
                <select class="select" id="c-loc" required>
                  <option value="">— Select room / hall —</option>
                  ${buildings.map((b) => `
                    <optgroup label="${esc(b)}">
                      ${state.locations.filter((l) => l.building === b).map((l) => `
                        <option value="${l.id}">${esc(l.room_code)} — ${esc(l.location_type)} (${esc(l.floor)})</option>
                      `).join('')}
                    </optgroup>
                  `).join('')}
                </select>
              </div>
            </div>

            <div class="field">
              <label for="c-title">Issue Title *</label>
              <input class="input" id="c-title" type="text" placeholder="e.g. Ceiling projector flickering in A-204" minlength="5" maxlength="120" required />
            </div>

            <div class="field">
              <label>Priority Level *</label>
              <div class="priority-selector">
                ${['Low', 'Medium', 'High', 'Critical'].map((p, idx) => `
                  <div class="priority-opt">
                    <input type="radio" id="prio-${p}" name="priority" value="${p}" ${idx === 1 ? 'checked' : ''} />
                    <label for="prio-${p}">${p}</label>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="field">
              <label for="c-desc">Detailed Description *</label>
              <textarea class="textarea" id="c-desc" placeholder="Describe the issue clearly: which seat/system/socket, when it started, and any safety hazard." minlength="10" required></textarea>
            </div>

            <div class="field">
              <label>Photo Evidence <span style="font-weight:400;color:var(--text-muted);">(Optional • Additional Feature #1)</span></label>
              <div class="upload-zone" id="upload-zone">
                <input type="file" id="c-file" accept="image/png,image/jpeg,image/webp" class="hidden" />
                <div style="color:var(--accent);margin-bottom:6px;">${ICONS.upload}</div>
                <strong style="display:block;font-size:13px;">Click or drag an image here to attach evidence</strong>
                <span style="font-size:11.5px;color:var(--text-muted);">PNG, JPG, or WEBP • Stored locally (max 5 MB)</span>
              </div>
              <div id="upload-preview-wrap">
                ${state.uploadedImageData ? `
                  <div class="upload-preview">
                    <img src="${state.uploadedImageData}" alt="Preview" />
                    <div style="flex:1;min-width:0;">
                      <strong style="display:block;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;">${esc(state.uploadedImageName)}</strong>
                      <span style="font-size:11px;color:var(--success);">Ready to attach locally</span>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm" id="remove-upload-btn">Remove</button>
                  </div>
                ` : ''}
              </div>
            </div>

            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;">
              <button type="button" class="btn btn-secondary" data-nav="student-home">Cancel</button>
              <button type="submit" class="btn btn-primary" id="submit-complaint-btn">Submit Ticket</button>
            </div>
          </form>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div class="card-header"><h3>Submission Checklist</h3></div>
          <div class="card-body">
            <ul class="guide-list">
              <li><span class="guide-num">1</span><span>Select the exact room code (e.g. <strong>LAB-04</strong> or <strong>A-204</strong>) so technicians locate the fault immediately.</span></li>
              <li><span class="guide-num">2</span><span>Use <strong>Critical</strong> only for active safety hazards, major power outages, or non-functional lab exams.</span></li>
              <li><span class="guide-num">3</span><span>Optional photos are saved directly to local disk (<code>/uploads</code>) with zero cloud transmission.</span></li>
              <li><span class="guide-num">4</span><span>Every status transition is recorded in an immutable <strong>Audit Timeline</strong> for full transparency.</span></li>
            </ul>
          </div>
        </div>
        <div class="card" style="overflow:hidden;">
          <img src="/images/facility-classroom.jpg" alt="CUI Sahiwal Classroom" style="height:150px;width:100%;object-fit:cover;" />
          <div class="card-body" style="padding:14px 18px;">
            <strong style="font-size:13px;">Typical Response Targets (SLA)</strong>
            <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;font-size:12px;color:var(--text-secondary);">
              <div style="display:flex;justify-content:space-between;"><span>Electricity</span><strong class="mono">6 hrs</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Internet Connectivity</span><strong class="mono">8 hrs</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Laboratories</span><strong class="mono">12 hrs</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Classrooms</span><strong class="mono">24 hrs</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Furniture</span><strong class="mono">48 hrs</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  return renderShell(
    content,
    'Submit New Complaint',
    'Module 1 • Complaint Submission & Tracking',
    `<button class="btn btn-secondary btn-sm" data-nav="student-home">Back to My Tickets</button>`
  );
}

// ---------------- Module 2: Admin Operations Queue ----------------
function renderAdminQueue() {
  const s = state.adminSummary ? state.adminSummary.totals : {
    total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0, active_critical: 0, resolution_rate: 0,
  };

  const content = `
    ${s.active_critical > 0 ? `
      <div class="alert-strip no-print">
        <div class="alert-strip-left">
          ${ICONS.alert}
          <span><strong>${s.active_critical} Critical</strong> ${s.active_critical === 1 ? 'ticket requires' : 'tickets require'} immediate maintenance dispatch.</span>
        </div>
        <button class="btn btn-sm" style="background:#dc2626;color:#fff;" data-filter-critical="1">Focus Critical</button>
      </div>
    ` : ''}

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Total Complaints</span>
          <div class="kpi-icon" style="background:var(--accent-soft);color:var(--accent);">${ICONS.inbox}</div>
        </div>
        <div class="kpi-value">${s.total}</div>
        <div class="kpi-foot">All campus facility reports</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Pending Review</span>
          <div class="kpi-icon" style="background:var(--warning-soft);color:var(--warning);">${ICONS.clock}</div>
        </div>
        <div class="kpi-value">${s.pending}</div>
        <div class="kpi-foot">Awaiting assignment or triage</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">In Progress</span>
          <div class="kpi-icon" style="background:#e0f2fe;color:#0369a1;">${ICONS.wrench}</div>
        </div>
        <div class="kpi-value">${s.in_progress}</div>
        <div class="kpi-foot">Dispatched to technical crews</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Resolution Rate</span>
          <div class="kpi-icon" style="background:var(--success-soft);color:var(--success);">${ICONS.check}</div>
        </div>
        <div class="kpi-value">${s.resolution_rate}%</div>
        <div class="kpi-foot">${s.resolved} resolved • ${s.rejected} rejected</div>
      </div>
    </div>

    <div class="status-pills no-print">
      ${[
        ['', 'All Tickets', s.total],
        ['Pending', 'Pending', s.pending],
        ['In Progress', 'In Progress', s.in_progress],
        ['Resolved', 'Resolved', s.resolved],
        ['Rejected', 'Rejected', s.rejected],
      ].map(([val, lbl, cnt]) => `
        <button class="status-pill-btn ${state.filters.status === val ? 'active' : ''}" data-status-pill="${val}">
          ${lbl} <span class="pill-count">${cnt}</span>
        </button>
      `).join('')}
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3>Facility Maintenance Queue</h3>
          <p>Prioritized automatically by severity. Click any row to update status, assign crew, and record remarks.</p>
        </div>
        <button class="btn btn-secondary btn-sm no-print" data-nav="admin-reports">${ICONS.chart} View Analytics</button>
      </div>
      ${renderFilterBar(true)}
      ${renderComplaintsTable(true)}
    </div>
  `;

  return renderShell(
    content,
    'Admin Operations Queue',
    'Module 2 • Administration & Maintenance',
    `<a class="btn btn-secondary btn-sm no-print" href="/api/reports/export.csv">${ICONS.download} Export CSV</a>
     <button class="btn btn-dark btn-sm no-print" data-nav="admin-reports">${ICONS.chart} Summary Report</button>`
  );
}

// ---------------- Shared Filter Bar & Table ----------------
function renderFilterBar(isAdmin) {
  const buildings = [...new Set(state.locations.map((l) => l.building))];
  return `
    <div class="filter-bar no-print">
      <div class="search-wrap">
        ${ICONS.search}
        <input class="input" id="filter-q" type="search" placeholder="${isAdmin ? 'Search ticket, room, title, or student…' : 'Search ticket code, room, or title…'}" value="${esc(state.filters.q)}" />
      </div>
      <select class="select filter-select" id="filter-category">
        <option value="">All Categories</option>
        ${state.categories.map((c) => `
          <option value="${c.id}" ${String(state.filters.category_id) === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>
        `).join('')}
      </select>
      <select class="select filter-select" id="filter-priority">
        <option value="">All Priorities</option>
        ${['Critical', 'High', 'Medium', 'Low'].map((p) => `
          <option value="${p}" ${state.filters.priority === p ? 'selected' : ''}>${p}</option>
        `).join('')}
      </select>
      ${isAdmin ? `
        <select class="select filter-select" id="filter-building">
          <option value="">All Buildings</option>
          ${buildings.map((b) => `
            <option value="${esc(b)}" ${state.filters.building === b ? 'selected' : ''}>${esc(b)}</option>
          `).join('')}
        </select>
      ` : ''}
      ${(state.filters.q || state.filters.status || state.filters.priority || state.filters.category_id || state.filters.building) ? `
        <button class="btn btn-ghost btn-sm" id="clear-filters-btn">Reset</button>
      ` : ''}
    </div>
  `;
}

function renderComplaintsTable(isAdmin) {
  if (!state.complaints.length) {
    return `
      <div class="empty-state">
        ${ICONS.inbox}
        <h4>No matching complaints found</h4>
        <p>${isAdmin ? 'Try clearing filters to view all submitted tickets.' : 'Submit your first facility issue using the button above.'}</p>
      </div>
    `;
  }

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Issue &amp; Location</th>
            <th>Category</th>
            ${isAdmin ? '<th>Submitted By</th>' : ''}
            <th>Priority</th>
            <th>Status</th>
            <th>${isAdmin ? 'Assigned Crew' : 'Updated'}</th>
          </tr>
        </thead>
        <tbody>
          ${state.complaints.map((c) => `
            <tr data-open-ticket="${c.id}">
              <td><span class="mono" style="font-weight:700;color:var(--accent);font-size:12.5px;">${esc(c.ticket_code)}</span></td>
              <td class="ticket-title-cell">
                <strong>${esc(c.title)}</strong>
                <span>${esc(c.building)} • ${esc(c.room_code)} (${esc(c.location_type)})${c.attachment_path ? ' • 📎 Photo' : ''}</span>
              </td>
              <td>
                <span class="cat-chip">
                  <span class="cat-dot" style="background:${esc(c.category_color)}"></span>
                  ${esc(c.category_name)}
                </span>
              </td>
              ${isAdmin ? `
                <td>
                  <div style="font-size:12.5px;font-weight:600;">${esc(c.student_name)}</div>
                  <div class="mono" style="font-size:11px;color:var(--text-muted);">${esc(c.student_reg_no)}</div>
                </td>
              ` : ''}
              <td>${prioBadge(c.priority)}</td>
              <td>${statusBadge(c.status)}</td>
              <td style="font-size:12px;color:var(--text-secondary);">
                ${isAdmin
                  ? (c.assigned_to ? esc(c.assigned_to) : '<span style="color:var(--slate-400);">Unassigned</span>')
                  : esc(formatDate(c.updated_at))}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ---------------- Module 3: Analytics & Summary Reports ----------------
function buildDonutSvg(segments, total) {
  const size = 188;
  const r = 68;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  const circles = total === 0
    ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="22" />`
    : segments.filter((s) => s.value > 0).map((s) => {
        const len = (s.value / total) * circumference;
        const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="22"
          stroke-dasharray="${len} ${circumference - len}" stroke-dashoffset="${-offset}"
          transform="rotate(-90 ${cx} ${cy})" />`;
        offset += len;
        return el;
      }).join('');

  return `
    <svg viewBox="0 0 ${size} ${size}" width="188" height="188" aria-label="Status Distribution Donut Chart">
      ${circles}
      <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="28" font-weight="800" fill="#102030">${total}</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" font-weight="600" fill="#708090">TOTAL TICKETS</text>
    </svg>
  `;
}

function buildTrendSvg(points) {
  if (!points || !points.length) {
    return `<div style="padding:40px;text-align:center;color:var(--text-muted);">No recent complaint activity in the last 14 days.</div>`;
  }
  const w = 520;
  const h = 165;
  const padX = 28;
  const padY = 22;
  const maxVal = Math.max(...points.map((p) => p.count), 1);
  const stepX = points.length > 1 ? (w - padX * 2) / (points.length - 1) : 0;

  const coords = points.map((p, i) => ({
    x: padX + i * stepX,
    y: h - padY - (p.count / maxVal) * (h - padY * 2),
    day: p.day.slice(5),
    count: p.count,
  }));

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${h - padY} L ${coords[0].x} ${h - padY} Z`;

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;" aria-label="Complaint Trend Line Chart">
      <defs>
        <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2563eb" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#2563eb" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="#e2e6ea" stroke-width="1"/>
      <path d="${areaPath}" fill="url(#trendGrad)" />
      <path d="${linePath}" fill="none" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ${coords.map((c) => `
        <circle cx="${c.x}" cy="${c.y}" r="4.2" fill="#fff" stroke="#2563eb" stroke-width="2.4"/>
        <text x="${c.x}" y="${c.y - 10}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#102030">${c.count}</text>
        <text x="${c.x}" y="${h - 5}" text-anchor="middle" font-size="9.5" fill="#708090">${c.day}</text>
      `).join('')}
    </svg>
  `;
}

function renderAdminReports() {
  const rep = state.adminSummary;
  if (!rep) return renderShell('<p>Loading report…</p>', 'Summary & Analytics', 'Module 3');
  const t = rep.totals;

  const statusSegments = [
    { label: 'Pending', value: t.pending, color: '#d97706' },
    { label: 'In Progress', value: t.in_progress, color: '#2563eb' },
    { label: 'Resolved', value: t.resolved, color: '#059669' },
    { label: 'Rejected', value: t.rejected, color: '#dc2626' },
  ];

  const maxCatTotal = Math.max(...rep.by_category.map((c) => c.total), 1);
  const maxBldTotal = Math.max(...rep.by_building.map((b) => b.total), 1);

  const content = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Total Logged Tickets</span></div>
        <div class="kpi-value">${t.total}</div>
        <div class="kpi-foot">Across ${rep.by_category.length} facility categories</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Resolution Rate</span></div>
        <div class="kpi-value" style="color:var(--success);">${t.resolution_rate}%</div>
        <div class="kpi-foot">${t.resolved} of ${t.total} complaints resolved</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Avg. Resolution Time</span></div>
        <div class="kpi-value">${t.avg_resolution_hours}<span style="font-size:15px;font-weight:600;color:var(--text-muted);"> hrs</span></div>
        <div class="kpi-foot">Mean turnaround for closed tickets</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top"><span class="kpi-label">Active Critical</span></div>
        <div class="kpi-value" style="color:${t.active_critical > 0 ? 'var(--danger)' : 'var(--success)'};">${t.active_critical}</div>
        <div class="kpi-foot">High-severity unresolved items</div>
      </div>
    </div>

    <div class="charts-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h3>Status Distribution</h3>
            <p>Live lifecycle breakdown of all tickets</p>
          </div>
        </div>
        <div class="card-body">
          <div class="donut-wrap">
            ${buildDonutSvg(statusSegments, t.total)}
            <div class="donut-legend">
              ${statusSegments.map((s) => `
                <div class="legend-item">
                  <span class="legend-left"><span class="legend-swatch" style="background:${s.color}"></span>${s.label}</span>
                  <strong>${s.value} <span style="font-weight:400;color:var(--text-muted);">(${t.total ? Math.round((s.value / t.total) * 100) : 0}%)</span></strong>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3>Complaints by Facility Category</h3>
            <p>Stacked status view — Pending, In Progress, Resolved, Rejected</p>
          </div>
        </div>
        <div class="card-body">
          <div class="bar-chart">
            ${rep.by_category.map((c) => {
              const pPct = (c.pending / maxCatTotal) * 100;
              const iPct = (c.in_progress / maxCatTotal) * 100;
              const rPct = (c.resolved / maxCatTotal) * 100;
              const xPct = (c.rejected / maxCatTotal) * 100;
              return `
                <div class="bar-row">
                  <div class="bar-row-head">
                    <span class="cat-chip"><span class="cat-dot" style="background:${esc(c.color_hex)}"></span>${esc(c.name)}</span>
                    <strong>${c.total} <span style="font-weight:400;color:var(--text-muted);">(${c.resolved} resolved)</span></strong>
                  </div>
                  <div class="bar-track">
                    <div class="bar-seg" style="width:${rPct}%;background:#059669;" title="Resolved: ${c.resolved}"></div>
                    <div class="bar-seg" style="width:${iPct}%;background:#2563eb;" title="In Progress: ${c.in_progress}"></div>
                    <div class="bar-seg" style="width:${pPct}%;background:#d97706;" title="Pending: ${c.pending}"></div>
                    <div class="bar-seg" style="width:${xPct}%;background:#dc2626;" title="Rejected: ${c.rejected}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="charts-grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3>Building Incident Load</h3>
            <p>Open vs. resolved complaints per campus block</p>
          </div>
        </div>
        <div class="card-body">
          <div class="bar-chart">
            ${rep.by_building.map((b) => `
              <div class="bar-row">
                <div class="bar-row-head">
                  <strong>${esc(b.building)}</strong>
                  <span style="font-size:12px;color:var(--text-muted);">${b.open_count} open • ${b.resolved_count} resolved</span>
                </div>
                <div class="bar-track">
                  <div class="bar-seg" style="width:${(b.resolved_count / maxBldTotal) * 100}%;background:#059669;"></div>
                  <div class="bar-seg" style="width:${(b.open_count / maxBldTotal) * 100}%;background:#2563eb;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3>Recent Intake Activity (14 Days)</h3>
            <p>Daily volume of newly reported campus issues</p>
          </div>
        </div>
        <div class="card-body">
          ${buildTrendSvg(rep.recent_trend)}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3>Executive Category Summary Table</h3>
          <p>Exportable snapshot ready for Estate Directorate weekly review.</p>
        </div>
        <div class="no-print" style="display:flex;gap:8px;">
          <a class="btn btn-secondary btn-sm" href="/api/reports/export.csv">${ICONS.download} Download CSV</a>
          <button class="btn btn-dark btn-sm" id="print-report-btn">${ICONS.printer} Print Report</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Facility Category</th>
              <th>SLA Target</th>
              <th>Total</th>
              <th>Pending</th>
              <th>In Progress</th>
              <th>Resolved</th>
              <th>Rejected</th>
            </tr>
          </thead>
          <tbody>
            ${rep.by_category.map((c) => `
              <tr style="cursor:default;">
                <td><span class="cat-chip"><span class="cat-dot" style="background:${esc(c.color_hex)}"></span>${esc(c.name)}</span></td>
                <td class="mono">${c.default_sla_hours} hrs</td>
                <td><strong>${c.total}</strong></td>
                <td>${c.pending}</td>
                <td>${c.in_progress}</td>
                <td style="color:var(--success);font-weight:700;">${c.resolved}</td>
                <td style="color:var(--danger);">${c.rejected}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  return renderShell(
    content,
    'Summary & Analytics Report',
    'Module 3 • Reporting & Analytics (Pure Local SVG)',
    `<a class="btn btn-secondary btn-sm no-print" href="/api/reports/export.csv">${ICONS.download} Export CSV</a>
     <button class="btn btn-primary btn-sm no-print" id="print-report-btn-top">${ICONS.printer} Print Report</button>`
  );
}

// ---------------- Ticket Detail / Manage Slide-Over Drawer ----------------
async function openTicketDrawer(complaintId) {
  const backdrop = document.getElementById('drawer-backdrop');
  const panel = document.getElementById('drawer-panel');
  backdrop.classList.remove('hidden');
  panel.classList.remove('hidden');
  panel.innerHTML = `<div class="drawer-body" style="display:flex;align-items:center;justify-content:center;"><div class="boot-spinner"></div></div>`;

  try {
    const data = await api(`/api/complaints/${complaintId}`);
    renderTicketDrawerContent(data.complaint, data.logs);
  } catch (err) {
    toast(err.message, 'error');
    closeDrawer();
  }
}

function renderTicketDrawerContent(c, logs) {
  const isAdmin = state.user.role === 'admin';
  const panel = document.getElementById('drawer-panel');

  panel.innerHTML = `
    <div class="drawer-header">
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="mono" style="font-weight:800;color:var(--accent);font-size:13px;">${esc(c.ticket_code)}</span>
          ${statusBadge(c.status)}
          ${prioBadge(c.priority)}
        </div>
        <h3 style="margin:0;font-size:18px;letter-spacing:-0.02em;">${esc(c.title)}</h3>
      </div>
      <button class="drawer-close" id="drawer-close-btn" aria-label="Close">&times;</button>
    </div>

    <div class="drawer-body">
      <p style="margin:0;color:var(--text-secondary);font-size:13.5px;line-height:1.6;">${esc(c.description)}</p>

      <div class="meta-grid">
        <div class="meta-item"><label>Category</label><span>${esc(c.category_name)} (${c.category_sla_hours}h SLA)</span></div>
        <div class="meta-item"><label>Location</label><span>${esc(c.building)} • ${esc(c.room_code)}</span></div>
        <div class="meta-item"><label>Submitted By</label><span>${esc(c.student_name)} (${esc(c.student_reg_no)})</span></div>
        <div class="meta-item"><label>Submitted At</label><span>${formatDate(c.created_at)}</span></div>
        <div class="meta-item"><label>Assigned Crew</label><span>${c.assigned_to ? esc(c.assigned_to) : 'Unassigned'}</span></div>
        <div class="meta-item"><label>Resolved At</label><span>${c.resolved_at ? formatDate(c.resolved_at) : '—'}</span></div>
      </div>

      ${c.attachment_path ? `
        <div style="margin-bottom:18px;">
          <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);">Attached Photo Evidence</strong>
          <img src="${esc(c.attachment_path)}" alt="Photo evidence" class="evidence-thumb" data-lightbox="${esc(c.attachment_path)}" />
        </div>
      ` : ''}

      ${c.admin_remarks ? `
        <div style="padding:13px 15px;border-radius:10px;background:var(--accent-soft);border:1px solid #bfdbfe;margin-bottom:18px;">
          <strong style="display:block;font-size:11.5px;text-transform:uppercase;letter-spacing:0.06em;color:#1e40af;margin-bottom:3px;">Official Admin Remarks</strong>
          <span style="font-size:13px;color:#1e3a8a;">${esc(c.admin_remarks)}</span>
        </div>
      ` : ''}

      ${isAdmin ? `
        <div style="padding:16px;border-radius:12px;background:#fafbf9;border:1px solid var(--slate-200);margin-bottom:20px;">
          <strong style="display:block;font-size:13.5px;margin-bottom:12px;">Update Status &amp; Maintenance Action</strong>
          <form id="admin-update-form" data-id="${c.id}">
            <div class="form-row">
              <div class="field">
                <label for="u-status">Status</label>
                <select class="select" id="u-status">
                  ${['Pending', 'In Progress', 'Resolved', 'Rejected'].map((st) => `
                    <option value="${st}" ${c.status === st ? 'selected' : ''}>${st}</option>
                  `).join('')}
                </select>
              </div>
              <div class="field">
                <label for="u-priority">Priority</label>
                <select class="select" id="u-priority">
                  ${['Low', 'Medium', 'High', 'Critical'].map((pr) => `
                    <option value="${pr}" ${c.priority === pr ? 'selected' : ''}>${pr}</option>
                  `).join('')}
                </select>
              </div>
            </div>
            <div class="field">
              <label for="u-assigned">Assigned Crew / Technician</label>
              <input class="input" id="u-assigned" type="text" placeholder="e.g. Electrical Wing — Usman R." value="${esc(c.assigned_to || '')}" />
            </div>
            <div class="field">
              <label for="u-remarks">Admin Remarks / Resolution Note</label>
              <textarea class="textarea" id="u-remarks" style="min-height:74px;" placeholder="Enter inspection findings or resolution summary…">${esc(c.admin_remarks || '')}</textarea>
            </div>
            <button class="btn btn-primary btn-full" type="submit" id="save-update-btn">Save Update &amp; Log Audit Entry</button>
          </form>
        </div>
      ` : ''}

      <div>
        <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);">
          Audit Trail Timeline (${logs.length} ${logs.length === 1 ? 'entry' : 'entries'})
        </strong>
        <div class="timeline">
          ${logs.map((l) => {
            const dotCls = l.new_status === 'Resolved' ? 'resolved' : l.new_status === 'Pending' ? 'pending' : l.new_status === 'Rejected' ? 'rejected' : '';
            return `
              <div class="timeline-item">
                <span class="timeline-dot ${dotCls}"></span>
                <div class="timeline-head">
                  <strong>${l.old_status ? `${esc(l.old_status)} → ${esc(l.new_status)}` : esc(l.new_status)}</strong>
                  <span class="timeline-time">${formatDate(l.created_at)}</span>
                </div>
                <div class="timeline-note">${esc(l.note)}</div>
                <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">By ${esc(l.actor_name)} (${esc(l.actor_role)})</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('drawer-close-btn')?.addEventListener('click', closeDrawer);
  panel.querySelector('[data-lightbox]')?.addEventListener('click', (e) => {
    openLightbox(e.currentTarget.getAttribute('data-lightbox'));
  });

  const updateForm = document.getElementById('admin-update-form');
  if (updateForm) {
    updateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('save-update-btn');
      btn.disabled = true;
      btn.textContent = 'Saving…';
      try {
        const res = await api(`/api/complaints/${c.id}/status`, {
          method: 'PATCH',
          body: {
            status: document.getElementById('u-status').value,
            priority: document.getElementById('u-priority').value,
            assigned_to: document.getElementById('u-assigned').value.trim(),
            admin_remarks: document.getElementById('u-remarks').value.trim(),
            note: document.getElementById('u-remarks').value.trim() || `Status updated to ${document.getElementById('u-status').value}.`,
          },
        });
        toast(`Updated ${res.complaint.ticket_code} → ${res.complaint.status}`, 'success');
        await refreshActiveData();
        render();
        renderTicketDrawerContent(res.complaint, res.logs);
      } catch (err) {
        toast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Save Update & Log Audit Entry';
      }
    });
  }
}

function closeDrawer() {
  document.getElementById('drawer-backdrop').classList.add('hidden');
  document.getElementById('drawer-panel').classList.add('hidden');
}

function openLightbox(src) {
  const lb = document.getElementById('lightbox');
  document.getElementById('lightbox-img').src = src;
  lb.classList.remove('hidden');
}

// ---------------- Render & Event Binding ----------------
function render() {
  const root = document.getElementById('app');
  if (!state.user) {
    root.innerHTML = renderAuth();
    bindAuthEvents();
    return;
  }

  let html = '';
  if (state.view === 'student-home') html = renderStudentHome();
  else if (state.view === 'student-submit') html = renderStudentSubmit();
  else if (state.view === 'admin-queue') html = renderAdminQueue();
  else if (state.view === 'admin-reports') html = renderAdminReports();
  root.innerHTML = html;
  bindAppEvents();
}

function bindAuthEvents() {
  document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.authTab = btn.getAttribute('data-auth-tab');
      render();
    });
  });

  document.querySelectorAll('[data-demo-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-demo-role');
      if (role === 'admin') {
        document.getElementById('login-id').value = 'admin@cuisahiwal.edu.pk';
        document.getElementById('login-pw').value = 'Admin@123';
      } else {
        document.getElementById('login-id').value = 'ayesha.fa23@cuisahiwal.edu.pk';
        document.getElementById('login-pw').value = 'Student@123';
      }
      toast(`Filled ${role} demo credentials — click Sign In!`, 'info');
    });
  });

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      errBox.classList.add('hidden');
      const btn = document.getElementById('login-submit');
      btn.disabled = true;
      btn.textContent = 'Signing in…';
      try {
        const res = await api('/api/auth/login', {
          method: 'POST',
          body: {
            identifier: document.getElementById('login-id').value.trim(),
            password: document.getElementById('login-pw').value,
          },
        });
        state.user = res.user;
        state.filters = { status: '', priority: '', category_id: '', building: '', q: '' };
        await loadWorkspaceData();
        state.view = state.user.role === 'admin' ? 'admin-queue' : 'student-home';
        toast(`Welcome, ${state.user.full_name}!`, 'success');
        render();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = 'Sign In to FixCampus';
      }
    });
  }

  const regForm = document.getElementById('register-form');
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('auth-error');
      errBox.classList.add('hidden');
      const btn = document.getElementById('reg-submit');
      btn.disabled = true;
      try {
        const res = await api('/api/auth/register', {
          method: 'POST',
          body: {
            full_name: document.getElementById('reg-name').value.trim(),
            reg_no: document.getElementById('reg-no').value.trim(),
            email: document.getElementById('reg-email').value.trim(),
            department: document.getElementById('reg-dept').value,
            password: document.getElementById('reg-pw').value,
          },
        });
        state.user = res.user;
        state.filters = { status: '', priority: '', category_id: '', building: '', q: '' };
        await loadWorkspaceData();
        state.view = 'student-home';
        toast('Account created! Welcome to FixCampus.', 'success');
        render();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
        btn.disabled = false;
      }
    });
  }
}

let searchDebounce = null;
function bindAppEvents() {
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = btn.getAttribute('data-nav');
      if (target !== 'student-submit') state.preselectCategoryId = null;
      state.view = target;
      await refreshActiveData();
      render();
    });
  });

  document.querySelectorAll('[data-quick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.preselectCategoryId = btn.getAttribute('data-quick-cat');
      state.view = 'student-submit';
      render();
    });
  });

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    state.user = null;
    state.authTab = 'login';
    closeDrawer();
    toast('Signed out securely.', 'info');
    render();
  });

  document.querySelectorAll('[data-open-ticket]').forEach((row) => {
    row.addEventListener('click', () => openTicketDrawer(row.getAttribute('data-open-ticket')));
  });

  document.querySelectorAll('[data-status-pill]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.filters.status = btn.getAttribute('data-status-pill');
      await refreshActiveData();
      render();
    });
  });

  document.querySelector('[data-filter-critical]')?.addEventListener('click', async () => {
    state.filters.priority = 'Critical';
    state.filters.status = '';
    await refreshActiveData();
    render();
  });

  const qInput = document.getElementById('filter-q');
  if (qInput) {
    qInput.addEventListener('input', () => {
      state.filters.q = qInput.value;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(async () => {
        await refreshActiveData();
        render();
        const fresh = document.getElementById('filter-q');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      }, 220);
    });
  }

  document.getElementById('filter-category')?.addEventListener('change', async (e) => {
    state.filters.category_id = e.target.value;
    await refreshActiveData();
    render();
  });

  document.getElementById('filter-priority')?.addEventListener('change', async (e) => {
    state.filters.priority = e.target.value;
    await refreshActiveData();
    render();
  });

  document.getElementById('filter-building')?.addEventListener('change', async (e) => {
    state.filters.building = e.target.value;
    await refreshActiveData();
    render();
  });

  document.getElementById('clear-filters-btn')?.addEventListener('click', async () => {
    state.filters = { status: '', priority: '', category_id: '', building: '', q: '' };
    await refreshActiveData();
    render();
  });

  document.getElementById('print-report-btn')?.addEventListener('click', () => window.print());
  document.getElementById('print-report-btn-top')?.addEventListener('click', () => window.print());

  // Complaint Submission Form
  const uploadZone = document.getElementById('upload-zone');
  const fileInput = document.getElementById('c-file');
  if (uploadZone && fileInput) {
    const handleFile = (file) => {
      if (!file) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        toast('Only PNG, JPG, or WEBP images are allowed.', 'error');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast('Image exceeds the 5 MB local limit.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        state.uploadedImageData = reader.result;
        state.uploadedImageName = file.name;
        const wrap = document.getElementById('upload-preview-wrap');
        if (wrap) {
          wrap.innerHTML = `
            <div class="upload-preview">
              <img src="${state.uploadedImageData}" alt="Preview" />
              <div style="flex:1;min-width:0;">
                <strong style="display:block;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;">${esc(file.name)}</strong>
                <span style="font-size:11px;color:var(--success);">Ready to attach locally</span>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="remove-upload-btn">Remove</button>
            </div>
          `;
          document.getElementById('remove-upload-btn')?.addEventListener('click', () => {
            state.uploadedImageData = null;
            state.uploadedImageName = null;
            fileInput.value = '';
            wrap.innerHTML = '';
          });
        }
      };
      reader.readAsDataURL(file);
    };

    uploadZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.classList.add('drag');
    });
    uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag'));
    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.classList.remove('drag');
      handleFile(e.dataTransfer.files[0]);
    });
  }

  document.getElementById('remove-upload-btn')?.addEventListener('click', () => {
    state.uploadedImageData = null;
    state.uploadedImageName = null;
    render();
  });

  const cForm = document.getElementById('complaint-form');
  if (cForm) {
    cForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('submit-error');
      errBox.classList.add('hidden');
      const btn = document.getElementById('submit-complaint-btn');
      btn.disabled = true;
      btn.textContent = 'Submitting…';
      try {
        const prioEl = cForm.querySelector('input[name="priority"]:checked');
        const res = await api('/api/complaints', {
          method: 'POST',
          body: {
            category_id: Number(document.getElementById('c-cat').value),
            location_id: Number(document.getElementById('c-loc').value),
            title: document.getElementById('c-title').value.trim(),
            description: document.getElementById('c-desc').value.trim(),
            priority: prioEl ? prioEl.value : 'Medium',
            attachment_data: state.uploadedImageData,
          },
        });
        state.uploadedImageData = null;
        state.uploadedImageName = null;
        state.preselectCategoryId = null;
        await refreshActiveData();
        state.view = 'student-home';
        render();
        toast(`Ticket ${res.complaint.ticket_code} submitted successfully!`, 'success');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
        btn.disabled = false;
        btn.textContent = 'Submit Ticket';
      }
    });
  }
}

// Global listeners
document.getElementById('drawer-backdrop')?.addEventListener('click', closeDrawer);
document.getElementById('lightbox-close')?.addEventListener('click', () => {
  document.getElementById('lightbox').classList.add('hidden');
});
document.getElementById('lightbox')?.addEventListener('click', (e) => {
  if (e.target.id === 'lightbox') document.getElementById('lightbox').classList.add('hidden');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeDrawer();
    document.getElementById('lightbox').classList.add('hidden');
  }
});

bootstrap();
