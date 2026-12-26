'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const dbMod = require('../db');
const { createServer } = require('../server');

let server;
let baseUrl;
let studentCookie = '';
let adminCookie = '';
let createdComplaintId = null;

async function req(method, path, { body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const parsedCookie = setCookie ? setCookie.split(';')[0] : null;
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, cookie: parsedCookie, contentType: ct };
}

describe('FixCampus — Comprehensive System & Negative Test Suite', () => {
  before(async () => {
    dbMod.initDatabase({ reset: true });
    server = createServer();
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    dbMod.closeDb();
  });

  it('TC-01 [Compliance]: Database contains strictly 5 normalized tables and SQLite engine', async () => {
    const res = await req('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.table_count, 5);
    assert.deepEqual(
      res.data.tables.sort(),
      ['categories', 'complaint_logs', 'complaints', 'locations', 'users']
    );
  });

  it('TC-02 [Positive]: Student logs in successfully with valid credentials', async () => {
    const res = await req('POST', '/api/auth/login', {
      body: { identifier: 'ayesha.fa23@cuisahiwal.edu.pk', password: 'Student@123' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.user.role, 'student');
    assert.ok(res.cookie);
    studentCookie = res.cookie;
  });

  it('TC-03 [Negative]: Login fails with invalid password (returns 401)', async () => {
    const res = await req('POST', '/api/auth/login', {
      body: { identifier: 'ayesha.fa23@cuisahiwal.edu.pk', password: 'WrongPassword!' },
    });
    assert.equal(res.status, 401);
    assert.match(res.data.error, /invalid credentials/i);
  });

  it('TC-04 [Negative]: Student complaint submission fails when required fields are empty/too short (400)', async () => {
    const res = await req('POST', '/api/complaints', {
      cookie: studentCookie,
      body: { category_id: 1, location_id: 1, title: 'Hi', description: 'Short', priority: 'Medium' },
    });
    assert.equal(res.status, 400);
    assert.match(res.data.error, /minimum 5 characters/i);
  });

  it('TC-05 [Positive]: Student submits valid complaint and receives auto ticket code + audit log', async () => {
    const res = await req('POST', '/api/complaints', {
      cookie: studentCookie,
      body: {
        category_id: 4,
        location_id: 2,
        title: 'Sparking socket near door in A-204',
        description: 'Right-side power outlet sparked when a laptop adapter was plugged in during morning class.',
        priority: 'Critical',
      },
    });
    assert.equal(res.status, 201);
    assert.match(res.data.complaint.ticket_code, /^CUI-\d{4}-\d{4}$/);
    assert.equal(res.data.complaint.status, 'Pending');
    createdComplaintId = res.data.complaint.id;

    const detail = await req('GET', `/api/complaints/${createdComplaintId}`, { cookie: studentCookie });
    assert.equal(detail.status, 200);
    assert.equal(detail.data.logs.length, 1);
  });

  it('TC-06 [Negative / RBAC]: Student cannot access Admin Summary Report or update ticket status (403)', async () => {
    const sumRes = await req('GET', '/api/reports/summary', { cookie: studentCookie });
    assert.equal(sumRes.status, 403);

    const patchRes = await req('PATCH', `/api/complaints/${createdComplaintId}/status`, {
      cookie: studentCookie,
      body: { status: 'Resolved' },
    });
    assert.equal(patchRes.status, 403);
  });

  it('TC-07 [Positive]: Admin logs in, updates complaint status, and audit trail appends entry', async () => {
    const login = await req('POST', '/api/auth/login', {
      body: { identifier: 'admin@cuisahiwal.edu.pk', password: 'Admin@123' },
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.role, 'admin');
    adminCookie = login.cookie;

    const patch = await req('PATCH', `/api/complaints/${createdComplaintId}/status`, {
      cookie: adminCookie,
      body: {
        status: 'Resolved',
        priority: 'Critical',
        assigned_to: 'Electrical Wing — Usman R.',
        admin_remarks: 'Replaced burnt socket module and tested grounding.',
      },
    });
    assert.equal(patch.status, 200);
    assert.equal(patch.data.complaint.status, 'Resolved');
    assert.ok(patch.data.complaint.resolved_at);
    assert.equal(patch.data.logs.length, 2);
  });

  it('TC-08 [Negative]: Admin status update rejects invalid status value (400)', async () => {
    const res = await req('PATCH', `/api/complaints/${createdComplaintId}/status`, {
      cookie: adminCookie,
      body: { status: 'ArchivedForever' },
    });
    assert.equal(res.status, 400);
    assert.match(res.data.error, /invalid status/i);
  });

  it('TC-09 [Negative / Upload]: Unsupported image mime type is rejected on complaint submission (400)', async () => {
    const res = await req('POST', '/api/complaints', {
      cookie: studentCookie,
      body: {
        category_id: 1,
        location_id: 1,
        title: 'Bad attachment format test',
        description: 'Testing that executable or SVG uploads are blocked server-side.',
        priority: 'Low',
        attachment_data: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      },
    });
    assert.equal(res.status, 400);
    assert.match(res.data.error, /unsupported image type/i);
  });

  it('TC-10 [Positive]: Admin generates Summary Analytics JSON and CSV export successfully', async () => {
    const rep = await req('GET', '/api/reports/summary', { cookie: adminCookie });
    assert.equal(rep.status, 200);
    assert.ok(rep.data.totals.total >= 13);
    assert.equal(rep.data.by_category.length, 5);

    const csv = await req('GET', '/api/reports/export.csv', { cookie: adminCookie });
    assert.equal(csv.status, 200);
    assert.match(csv.contentType, /text\/csv/);
    assert.match(csv.data, /"Ticket Code","Title","Category"/);
  });
});
