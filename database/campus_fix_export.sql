-- ============================================================================
-- FixCampus — Campus Complaint and Maintenance Management System
-- COMSATS University Islamabad, Sahiwal Campus (CSE-494 SPM Final-term 2026)
-- SQLite Database Export generated at: 2026-12-24T18:03:14.155Z
-- Strictly 5 tables | Single database engine: SQLite 3
-- ============================================================================

PRAGMA foreign_keys = OFF;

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

-- Data for table: users
DELETE FROM users;
INSERT INTO users (id, reg_no, full_name, email, password_hash, role, department, created_at) VALUES (1, 'CUI-ADMIN-01', 'Engr. Salman Tariq', 'admin@cuisahiwal.edu.pk', 'fb00b56d5dee5d7f21e22caeec2975a1:78b939d599aa93c440744e0061bbfc9a5b7c3c0debf10fd1d3e7d8fe50aa2706d89fdfaed608ea95a06a2f708c0211e4973a42f6b2118f9fa0cafe18a1130c55', 'admin', 'Estate & Facilities Directorate', '2026-12-14 22:53:24');
INSERT INTO users (id, reg_no, full_name, email, password_hash, role, department, created_at) VALUES (2, 'FA23-BSE-014', 'Ayesha Siddique', 'ayesha.fa23@cuisahiwal.edu.pk', '8dc61f55bfa6c90f2f731d4681954f9f:bb01616704e6f2d262cb9adafef5325bcd54d82721c02e32970e01fb5bba23f0ab1eff13957ac5c25d57c9d971640ead68441bd26e61a336003d6b5980e39cc8', 'student', 'Software Engineering', '2026-12-15 18:53:24');
INSERT INTO users (id, reg_no, full_name, email, password_hash, role, department, created_at) VALUES (3, 'FA23-BSE-042', 'Muhammad Hamza', 'hamza.fa23@cuisahiwal.edu.pk', '0d0f2b951eabe7c0ed4ee368e726595e:5e16ef8a4d6e6e42124d2f965768da84c92d43991057a14017ebe405614a85342cd9ca33972c7aa36db6f371e7724db63e46544d68f4d4acc9bd1ec4655b0b29', 'student', 'Software Engineering', '2026-12-16 04:53:24');
INSERT INTO users (id, reg_no, full_name, email, password_hash, role, department, created_at) VALUES (4, 'FA23-BCS-019', 'Zainab Fatima', 'zainab.fa23@cuisahiwal.edu.pk', 'bc552416b4ba4e3692a8491fd116b1cc:72f14a3ccc370fb96b06d6f803b7afb9fbe270d9ca1d621ada59f43eb7e8732942da569602317f1dddf25f1fbc729e954b4c1391126c5e3cf243112e75683f98', 'student', 'Computer Science', '2026-12-16 14:53:24');

-- Data for table: categories
DELETE FROM categories;
INSERT INTO categories (id, name, description, default_sla_hours, icon_key, color_hex) VALUES (1, 'Classrooms', 'Projectors, whiteboards, AC/ventilation, podiums & acoustic fixtures', 24, 'classroom', '#2563EB');
INSERT INTO categories (id, name, description, default_sla_hours, icon_key, color_hex) VALUES (2, 'Laboratories', 'Workstations, lab monitors, UPS backup, software setups & peripherals', 12, 'lab', '#7C3AED');
INSERT INTO categories (id, name, description, default_sla_hours, icon_key, color_hex) VALUES (3, 'Furniture', 'Student desks, ergonomic chairs, doors, windows & cabinet hinges', 48, 'furniture', '#B45309');
INSERT INTO categories (id, name, description, default_sla_hours, icon_key, color_hex) VALUES (4, 'Electricity', 'Power sockets, lighting panels, fans, circuit breakers & generator feed', 6, 'electricity', '#DC2626');
INSERT INTO categories (id, name, description, default_sla_hours, icon_key, color_hex) VALUES (5, 'Internet Connectivity', 'Campus Wi-Fi access points, Ethernet ports, LAN switches & latency', 8, 'internet', '#0891B2');

-- Data for table: locations
DELETE FROM locations;
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (1, 'Academic Block A', 'Ground Floor', 'A-101', 'Lecture Hall');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (2, 'Academic Block A', '1st Floor', 'A-204', 'Classroom');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (3, 'Academic Block A', '2nd Floor', 'A-305', 'Seminar Room');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (4, 'Academic Block B', 'Ground Floor', 'B-108', 'Classroom');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (5, 'Academic Block B', '1st Floor', 'B-212', 'Lecture Hall');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (6, 'CS & SE Block C', 'Ground Floor', 'LAB-01', 'Computer Lab');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (7, 'CS & SE Block C', '1st Floor', 'LAB-04', 'Software Eng. Lab');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (8, 'CS & SE Block C', '1st Floor', 'LAB-06', 'Networks Lab');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (9, 'Central Library', 'Ground Floor', 'LIB-R1', 'Reading Hall');
INSERT INTO locations (id, building, floor, room_code, location_type) VALUES (10, 'Main Auditorium', 'Ground Floor', 'AUD-01', 'Auditorium');

-- Data for table: complaints
DELETE FROM complaints;
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (1, 'CUI-2026-0001', 2, 1, 2, 'HDMI projector flickering during SPM lecture', 'The ceiling-mounted Epson projector in A-204 keeps cutting to a blank blue screen every 3–4 minutes. Replacing or securing the HDMI cable may fix it.', 'High', 'Resolved', NULL, 'Replaced damaged 10m HDMI conduit cable and verified signal stability with lecture laptop.', 'AV Tech Team — Kashif M.', '2026-12-18 18:53:24', '2026-12-19 22:53:24', '2026-12-19 22:53:24');
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (2, 'CUI-2026-0002', 3, 2, 7, 'Five workstations failing to boot past BIOS', 'Systems #12 through #16 along the north wall in Software Engineering Lab 04 show no bootable device error after the power outage on Tuesday.', 'Critical', 'In Progress', NULL, 'Lab assistant confirmed CMOS reset on 2 units; SSD imaging underway for remaining 3 machines.', 'IT Lab Support — Bilal A.', '2026-12-20 22:53:24', '2026-12-24 04:53:24', NULL);
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (3, 'CUI-2026-0003', 4, 5, 9, 'Eduroam Wi-Fi drops constantly in Reading Hall', 'Students near the east windows cannot maintain an eduroam session for more than 2 minutes. Access point LED is blinking amber.', 'High', 'Pending', NULL, NULL, NULL, '2026-12-24 00:53:24', '2026-12-24 00:53:24', NULL);
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (4, 'CUI-2026-0004', 2, 4, 4, 'Front row wall sockets have no power supply', 'Three universal sockets along the instructor podium wall stopped working. Students cannot charge laptops during 3-hour lab-combined sessions.', 'High', 'In Progress', NULL, 'Electrician traced tripped 20A sub-breaker inside corridor DB panel. Replacement breaker requested.', 'Electrical Wing — Usman R.', '2026-12-22 06:53:24', '2026-12-24 12:53:24', NULL);
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (5, 'CUI-2026-0005', 3, 3, 1, 'Six broken tablet-arm chairs in back rows', 'Hinges on the writing tablets of 6 chairs in the last two rows of Lecture Hall A-101 are loose or detached, creating a safety hazard.', 'Medium', 'Resolved', NULL, 'Welding team repaired 4 hinges and replaced 2 damaged tablet arms from estate inventory.', 'Carpentry & Estate — Tariq N.', '2026-12-17 00:53:24', '2026-12-19 02:53:24', '2026-12-19 02:53:24');
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (6, 'CUI-2026-0006', 4, 2, 8, 'Cisco switch rack cooling fan unusually loud', 'The rack-mounted fan in Networks Lab 06 produces a grinding noise and intermittent overheating warning lights during afternoon sessions.', 'Medium', 'Pending', NULL, NULL, NULL, '2026-12-24 08:53:24', '2026-12-24 08:53:24', NULL);
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (7, 'CUI-2026-0007', 2, 4, 10, 'Two overhead aisle spotlights flickering', 'Stage-left aisle ceiling lights flicker continuously during seminars and orientations.', 'Low', 'Resolved', NULL, 'Replaced two LED driver ballasts during morning maintenance window.', 'Electrical Wing — Usman R.', '2026-12-19 10:53:24', '2026-12-20 20:53:24', '2026-12-20 20:53:24');
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (8, 'CUI-2026-0008', 3, 1, 5, 'Split AC remote missing & unit stuck on 28°C', 'Air conditioning unit near the rear row cannot be adjusted because the remote is missing from the podium drawer.', 'Low', 'Rejected', NULL, 'Duplicate ticket: AC remote already issued to B-212CR Representative under ticket CUI-2026-0000.', 'Estate Desk', '2026-12-20 08:53:24', '2026-12-21 04:53:24', '2026-12-21 04:53:24');
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (9, 'CUI-2026-0009', 2, 5, 6, 'Ethernet drops on Row C desktops', 'Eight desktops on Row C show "Unidentified Network" after patch panel maintenance.', 'High', 'Resolved', NULL, 'Re-terminated VLAN trunk ports 17–24 on switch B1-SW2.', 'Network Operations — Saad H.', '2026-12-21 08:53:24', '2026-12-22 10:53:24', '2026-12-22 10:53:24');
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (10, 'CUI-2026-0010', 4, 3, 3, 'Seminar room door closer leaks hydraulic fluid', 'The entrance door to A-305 slams shut loudly because the overhead hydraulic closer has lost pressure.', 'Medium', 'Pending', NULL, NULL, NULL, '2026-12-24 16:53:24', '2026-12-24 16:53:24', NULL);
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (11, 'CUI-2026-0011', 3, 1, 2, 'Whiteboard surface ghosting badly near center', 'Permanent residue remains on the center whiteboard making UML diagrams hard to read from the back rows.', 'Low', 'Resolved', NULL, 'Deep-cleaned with industrial board conditioner and replaced marker tray.', 'Janitorial Supervisor', '2026-12-18 01:53:24', '2026-12-18 18:53:24', '2026-12-18 18:53:24');
INSERT INTO complaints (id, ticket_code, student_id, category_id, location_id, title, description, priority, status, attachment_path, admin_remarks, assigned_to, created_at, updated_at, resolved_at) VALUES (12, 'CUI-2026-0012', 2, 4, 7, 'UPS backup alarm beeping continuously', 'The central UPS cabinet near the exit beeps every 10 seconds indicating weak battery bank voltage.', 'Critical', 'Pending', NULL, NULL, NULL, '2026-12-24 19:53:24', '2026-12-24 19:53:24', NULL);

-- Data for table: complaint_logs
DELETE FROM complaint_logs;
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (1, 1, 2, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-18 18:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (2, 1, 1, 'Pending', 'In Progress', 'Assigned to AV Tech Team (Kashif M.). Inspection scheduled before afternoon shift.', '2026-12-19 06:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (3, 1, 1, 'In Progress', 'Resolved', 'Replaced damaged HDMI cable and ran 20-minute projection test. Issue resolved.', '2026-12-19 22:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (4, 2, 3, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-20 22:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (5, 2, 1, 'Pending', 'In Progress', 'Marked Critical. Dispatched IT Lab Support to inspect power surge damage.', '2026-12-21 12:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (6, 2, 1, 'In Progress', 'In Progress', 'PC-12 & PC-13 restored; re-imaging PC-14, PC-15, and PC-16.', '2026-12-24 04:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (7, 3, 4, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-24 00:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (8, 4, 2, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-22 06:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (9, 4, 1, 'Pending', 'In Progress', 'Electrical Wing dispatched with multimeter to isolate affected branch circuit.', '2026-12-23 04:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (10, 5, 3, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-17 00:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (11, 5, 1, 'Pending', 'In Progress', 'Chairs tagged for safety removal and routed to maintenance workshop.', '2026-12-17 18:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (12, 5, 1, 'In Progress', 'Resolved', 'All 6 repaired chairs returned and verified stable.', '2026-12-19 02:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (13, 6, 4, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-24 08:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (14, 7, 2, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-19 10:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (15, 7, 1, 'Pending', 'In Progress', 'Scheduled with auditorium caretaker for scaffolding access.', '2026-12-20 03:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (16, 7, 1, 'In Progress', 'Resolved', 'LED drivers replaced; aisle illumination verified.', '2026-12-20 20:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (17, 8, 3, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-20 08:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (18, 8, 1, 'Pending', 'Rejected', 'Verified duplicate; replacement remote already delivered to class representative.', '2026-12-21 04:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (19, 9, 2, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-21 08:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (20, 9, 1, 'Pending', 'In Progress', 'Network team checking patch panel mapping for Row C.', '2026-12-21 20:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (21, 9, 1, 'In Progress', 'Resolved', 'VLAN assignment corrected; all 8 PCs online at 1 Gbps.', '2026-12-22 10:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (22, 10, 4, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-24 16:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (23, 11, 3, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-18 01:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (24, 11, 1, 'Pending', 'Resolved', 'Board restored and stocked with fresh dry-erase markers.', '2026-12-18 18:53:24');
INSERT INTO complaint_logs (id, complaint_id, changed_by, old_status, new_status, note, created_at) VALUES (25, 12, 2, NULL, 'Pending', 'Complaint submitted by student via FixCampus portal.', '2026-12-24 19:53:24');

PRAGMA foreign_keys = ON;
