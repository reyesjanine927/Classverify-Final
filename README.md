# ClassVerify: Smart Room-Based ID (Barcode) and Facial Recognition Attendance System

**Purpose:** Instructors and students use the barcode already printed on the university ID, plus a webcam photo, to log attendance in a classroom. The photo is proof that the person was physically there. Staff can search, review, correct and delete attendance records and see who was Present, Late or Absent.

**Live app:** `TODO: paste the client .vercel.app URL`  
**Live API:** `TODO: paste the server .vercel.app URL`

**Team:** `TODO: names`  **Roles:** `TODO: who did the database, API, React pages, hosting, docs`

**Stack:** React (Vite) + React Router · Node/Express REST API · PostgreSQL on Supabase · Vercel (two projects). No `supabase-js`; every query goes through the Express API.

## Pages
| Page | Route | What it does |
|---|---|---|
| Dashboard | `/` | Student/schedule counts, Present and Late today, latest check-ins |
| **Attendance records** | `/attendance` | **FR1–FR2, FR6:** list (newest first), search, status and schedule filters, paging, View / Edit / Delete with confirmation |
| | `/attendance/:id` | **FR3:** every column, photo proof, friendly "not found" |
| | `/attendance/new` | **FR4:** Add form (status may stay on Auto, optional webcam photo) |
| | `/attendance/:id/edit` | **FR5:** Edit form, pre-filled |
| Student Check-in | `/checkin` | Kiosk: choose schedule → scan barcode → verify student → webcam photo → saves one `attendance_log` row |
| Instructor | `/instructor` | Pick a schedule and a day: Present / Late / Absent counts, table with photo proof |
| Administration | `/admin` | Add / edit / delete students, add schedules |

## Major table: `attendance_log` (full CRUD)
| Column | Type | Rule |
|---|---|---|
| log_id | SERIAL, PK | auto |
| student_id | VARCHAR(20), FK → student | required (dropdown, shown by name) |
| schedule_id | VARCHAR(20), FK → schedule | required (dropdown, shown as subject · ID) |
| scan_time | TIMESTAMPTZ | required, valid date and time (Philippine time), not in the future; Add defaults to now |
| attendance_status | VARCHAR(10) | `Present`, `Late` or `Absent` (CHECK). On Add, leave it on Auto and the API picks Present if the scan is within 15 minutes of the class start, otherwise Late |
| remarks | VARCHAR(255) | optional, max 255 |
| photo_data | TEXT | optional on manual entries; JPG/PNG/WEBP data URL, max about 300 KB, shrunk to 480 px in the browser |
| created_at, updated_at | TIMESTAMPTZ | set by the API |

One record per student, per schedule, per day (unique index `one_checkin_per_day`). 20 sample rows.  
Lookups (read only): `student`, `schedule` (joined with `room` and `instructor`). `instructor` and `room` fill the schedule form.

## API routes
Errors use `{ "error": "...", "errors": ["..."] }`. Photos are never included in list JSON (`has_photo` only); they are fetched as images.

| Method | Route | Purpose | Success | Errors |
|---|---|---|---|---|
| GET | /api/attendance | List (`?q=&status=&schedule_id=`), newest first | 200 + array | 500 |
| GET | /api/attendance/:id | One record with student, schedule, room, instructor names | 200 + object | 404, 500 |
| POST | /api/attendance | Create | 201 + new record | 400, 500 |
| PUT | /api/attendance/:id | Update (omit `photo_data` to keep the photo) | 200 + updated record | 400, 404, 500 |
| DELETE | /api/attendance/:id | Delete | 204, no body | 404, 500 |
| GET | /api/attendance/:id/photo | Stored photo as an image | 200 | 404 |
| GET | /api/students, /api/schedules, /api/instructors, /api/rooms | Dropdown options | 200 + array | 500 |
| GET | /api/students/lookup?barcode= | Find a student by barcode (kiosk) | 200 | 400, 404 |
| GET | /api/students/:id/photo | Latest verified student photo | 200 | 404 |
| POST / PUT / DELETE | /api/students, /api/students/:id | Administration | 201 / 200 / 204 | 400, 404, 409 |
| POST | /api/schedules | Administration | 201 | 400 |
| GET | /api/schedules/:id/report?date= | Instructor report; students with no record that day are Absent | 200 | 400, 404 |
| GET | /api/dashboard | Counts and today's latest records | 200 | 500 |

## Run locally
1. Set up Supabase (below) and copy the pooler URI. For a quick local test you can also use any local PostgreSQL: put its URL in `DATABASE_URL` (SSL is skipped for `localhost`).
2. `cd server && cp .env.example .env` → fill `DATABASE_URL` → `npm install` → `npm run dev` (http://localhost:3000)
3. `cd client && cp .env.example .env` → `npm install` → `npm run dev` (http://localhost:5173)

The webcam needs `localhost` or HTTPS (the Vercel URL is HTTPS) and the browser's camera permission.

## Environment variables
| Where | Name | Meaning |
|---|---|---|
| server/.env | DATABASE_URL | Supabase transaction pooler URI (secret) |
| server/.env | CLIENT_URL | React site URL allowed by CORS |
| server/.env | PORT | Local port (3000) |
| client/.env | VITE_API_URL | API base URL, no `/api`, no trailing slash |

## Hosting (Vercel + Supabase)
1. **Supabase:** New project (Singapore). Connect → Transaction pooler (port 6543) → copy the URI and put your password in it. Use a password that is not one you use anywhere else (SR7).
2. SQL Editor: run `database/supabase_schema.sql`, then `database/supabase_seed.sql` (it also resets the ID counter).
3. **Vercel (server):** import the repo, Root Directory `server`, add `DATABASE_URL`, deploy. Open `/api/students`: you should see the student rows as JSON.
4. **Vercel (client):** same repo, Root Directory `client`, add `VITE_API_URL` = server URL, deploy.
5. Server project → add `CLIENT_URL` = client URL → redeploy. `client/vercel.json` keeps deep links such as `/attendance/3` working after a refresh.
6. Log in is not needed. Test every page on the live site. Check the Supabase dashboard the day before the defense; resume the project if it says Paused.

## Changes from the Database project
- MySQL → PostgreSQL: `AUTO_INCREMENT` → `SERIAL`, `ENUM` → `VARCHAR` + `CHECK`, `TIMESTAMP` → `TIMESTAMPTZ` (so Philippine time is displayed correctly wherever the server runs), names lowercased to snake_case, engine and charset options removed.
- **Photos moved into the database.** The PHP demo saved image files in `uploads/` and stored the path in `Photo_URL`. Vercel's disk is wiped between requests, so `attendance_log.photo_data` and `student.photo_data` now hold the (small) image itself, and the API serves it at `/api/attendance/:id/photo`. `Photo_URL` was removed from both tables.
- `attendance_log` gained `remarks`, `created_at`, `updated_at` (so the table has 5+ editable columns and an audit trail). `photo_data` is optional so staff can add a record without a camera.
- Added `UNIQUE (student_id, schedule_id, scan day)`: the PHP version meant to block double check-ins but its reply was never sent. A class meets every week, so the rule is per day instead of per schedule forever.
- The PHP `Absent` rule (registered students with no log) is now computed per day by `/api/schedules/:id/report`.
- Logic moved from PHP into Express: Present/Late (15-minute rule), duplicate check, validation, and the "latest verified photo" update on the student.
- `database/db_project.sql` is the original MySQL schema and data. **It was rebuilt from the normalization proof, so replace it with your own `mysqldump` before submitting.**

## Requirement map
FR1–FR3 `Attendance`, `AttendanceDetail` · FR4–FR5 `AttendanceForm` · FR6 `ConfirmDialog` · FR7 `validate.js` shared by browser and server · FR8 `Load`, `Msg` and empty states · FR9 responsive CSS (cards under 620 px, checked at 360 px) · FR10 labelled inputs, native `<dialog>`, keyboard-usable forms.  
SR1 `$1…` placeholders in `server/routes/*` · SR2 `.env` ignored, `.env.example` committed · SR3 `validateAttendance` / `validateStudent` / `validateSchedule` on every POST and PUT · SR4 no `dangerouslySetInnerHTML` · SR5 generic 500 message, `console.error` for details · SR6 `checkId()` before SQL · SR7 use a Supabase password that is not a personal one.

## Not built
There is no login (the original demo had none). The proposal's instructor step (scan the instructor's ID and verify their face before the class opens) is not in this version.

## Screenshots
| List (desktop) | List (360 px) | Add form (360 px) |
|---|---|---|
| ![list](docs/list-desktop.png) | ![mobile list](docs/list-mobile-360.png) | ![mobile form](docs/form-mobile-360.png) |
