# FixCampus — Campus Complaint & Maintenance Management System
**COMSATS University Islamabad, Sahiwal Campus**  
Course: **Software Project Management (CSE-494)** — Final-term Examinations Fall-2026 (50 Marks, CLO-5)

---

## Quick Start (One-Click Demo)
Requires **Node.js ≥ 22.5** (uses built-in `node:sqlite` — **zero `npm install` needed!**).

- **Windows:** Double-click `start.bat` (opens `http://localhost:3000` automatically).
- **Terminal:**
  ```bash
  node server.js
  ```

### Demo Accounts
| Role | Email / Reg. No. | Password |
|------|------------------|----------|
| **Administrator** | `admin@cuisahiwal.edu.pk` | `Admin@123` |
| **Student** | `ayesha.fa23@cuisahiwal.edu.pk` *(or `FA23-BSE-014`)* | `Student@123` |

*(You can also click the one-click **Demo Access** cards right on the Sign-In page.)*

---

## Useful Commands
```bash
npm start        # Start local offline server on http://localhost:3000
npm test         # Run all 10 automated tests (5 positive/compliance + 5 negative/security)
npm run seed     # Reset & re-seed database with 12 realistic complaints + regenerate SQL dump
npm run export-sql  # Export database/campus_fix_export.sql
```

---

## Submission Package Contents
| Deliverable | Path |
|-------------|------|
| Working Web Application | `server.js`, `db.js`, `public/`, `start.bat` |
| Live SQLite Database | `database/campus_fix.db` |
| SQL Schema + Seed Dump | `database/campus_fix_export.sql` |
| Automated Test Suite (10/10 PASS) | `tests/app.test.js` |
| Complete 12-Section SPM Report (PDF) | `docs/FixCampus_SPM_Management_Plan.pdf` *(source: `.html`)* |
| Official COMSATS Template Report (PDF) | `docs/FixCampus_CUI_Official_Report.pdf` *(source: `.html`)* |
| Live Application Screenshots (6 PNGs) | `docs/screenshots/` |

> **Tip to produce the final PDF:** Open `docs/SPM_Project_Management_Report.html` in Chrome or Edge and click **"Print / Save as PDF"** at the top right.

---

## Strict Compliance with All 12 Mandatory Limitations
1. **3-Day Deadline:** Completed within 3 days (72-hour baseline).
2. **Max 3 Main Functional Modules:**
   - Module 1: Student Complaint Submission & Tracking
   - Module 2: Admin Operations Queue & Maintenance Status Updates
   - Module 3: Reporting & Analytics Summary (pure inline SVG charts)
3. **1 Database Type:** SQLite 3 only (`node:sqlite`, zero external DB server).
4. **Max 2 User Roles:** `student` and `admin` (enforced by DB `CHECK` constraint).
5. **Max 5 Database Tables:** `users`, `categories`, `locations`, `complaints`, `complaint_logs`.
6. **No AI / ML / ChatGPT / Automation:** 100% deterministic SQL & JS.
7. **No Payments / External APIs / Cloud:** 100% offline localhost; zero CDNs.
8. **≥ 3 Working Functionalities:** Auth, submission CRUD, multi-filter queue, status workflow, audit trail, SVG analytics, CSV export, print view.
9. **Student Ownership:** Clean, readable, zero-dependency codebase.
10. **Max 2 Additional Features:**
    - Add-On #1: Optional local photo evidence upload (`/uploads`)
    - Add-On #2: Immutable audit trail timeline + CSV/Print report export
11. **Progress Evidence:** Full planned vs. actual table & sample progress report in the SPM Report.
12. **≥ 3 Test Cases incl. 1 Negative:** **10 automated tests** including **5 negative/RBAC/security tests** — all passing (`10/10 PASS`).
