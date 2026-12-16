# ClassVerify

**Smart Room-Based ID (Barcode) and Facial Recognition Attendance System**

ClassVerify lets students log attendance in a classroom by scanning the barcode already printed on their university ID and taking a webcam photo. The photo is proof that the student was physically present. Instructors and staff can search, review, correct and delete attendance records, and see who was **Present**, **Late** or **Absent** for any class on any day.

| | |
|---|---|
| **Live app** | `TODO: paste the client .vercel.app URL` |
| **Live API** | `TODO: paste the server .vercel.app URL` (try `/api/students`) |
| **Course** | WS1 · Web Systems and Technologies · BSIT 3B · Partido State University · AY 2026–2027, 1st Semester |
| **Built on** | Our group's Database project (MySQL), converted to PostgreSQL |

## Team

| Member | Role |
|---|---|
| `TODO: name` | `TODO: e.g. database and Supabase` |
| `TODO: name` | `TODO: e.g. Express API` |
| `TODO: name` | `TODO: e.g. React pages` |
| `TODO: name` | `TODO: e.g. hosting and documentation` |

## Tech stack

- **Front end:** React 18 (Vite) + React Router
- **Back end:** Node.js + Express REST API
- **Database:** PostgreSQL hosted on Supabase (accessed only through Express with `pg`)
- **Hosting:** Vercel, two projects (`client` and `server`)

No `supabase-js` is used. Every request goes **React → Express → PostgreSQL**.

## Pages

| Page | Route | What it does |
|---|---|---|
| Dashboard | `/` | Student and schedule counts, Present and Late today, latest check-ins |
| **Attendance records** | `/attendance` | **FR1, FR2, FR6:** list (newest first), search, status and schedule filters, paging, View / Edit / Delete with confirmation |
| | `/attendance/:id` | **FR3:** every column, photo proof, friendly "not found" message |
| | `/attendance/new` | **FR4:** Add form (status may stay on *Auto*, optional webcam photo) |
| | `/attendance/:id/edit` | **FR5:** Edit form, pre-filled with current values |
| Student Check-in | `/checkin` | Kiosk flow: choose schedule → scan barcode → verify student → webcam photo → saves one `attendance_log` row |
| Instructor | `/instructor` | Pick a schedule and a day to see Present / Late / Absent counts and a table with photo proof |
| Administration | `/admin` | Add, edit and delete students; add schedules |

## Major table: `attendance_log` (full CRUD)

| Column | Type | Rule |
|---|---|---|
| `log_id` | SERIAL, PK | Auto-generated |
| `student_id` | VARCHAR(20), FK → `student` | Required; dropdown, shown by name |
| `schedule_id` | VARCHAR(20), FK → `schedule` | Required; dropdown, shown as subject · ID |
| `scan_time` | TIMESTAMPTZ | Required, valid date and time (Philippine time), not in the future. Add defaults to now |
| `attendance_status` | VARCHAR(10) | `Present`, `Late` or `Absent` (CHECK). On Add, leave it on *Auto*: the API picks Present if the scan is within 15 minutes of class start, otherwise Late |
| `remarks` | VARCHAR(255) | Optional, max 255 characters |
| `photo_data` | TEXT | Optional for manual entries; JPG/PNG/WEBP data URL, max about 300 KB, shrunk to 480 px in the browser |
| `created_at`, `updated_at` | TIMESTAMPTZ | Set by the API |

A unique index (`one_checkin_per_day`) allows **one record per student, per schedule, per day**. The table is seeded with 20 realistic sample rows.

**Lookup tables (read only):** `student`, `schedule` (joined with `room` and `instructor`). `instructor` and `room` also fill the schedule form.

## API routes

Errors use the shape `{ "error": "...", "errors": ["..."] }`. Photos are never included in list JSON (only a `has_photo` flag); they are fetched as images.

| Method | Route | Purpose | Success | Errors |
|---|---|---|---|---|
| GET | `/api/attendance` | List (`?q=&status=&schedule_id=`), newest first | 200 + array | 500 |
| GET | `/api/attendance/:id` | One record with student, schedule, room and instructor names | 200 + object | 404, 500 |
| POST | `/api/attendance` | Create | 201 + new record | 400, 500 |
| PUT | `/api/attendance/:id` | Update (omit `photo_data` to keep the current photo) | 200 + updated record | 400, 404, 500 |
| DELETE | `/api/attendance/:id` | Delete | 204, no body | 404, 500 |
| GET | `/api/attendance/:id/photo` | Stored photo as an image | 200 | 404 |
| GET | `/api/students`, `/api/schedules`, `/api/instructors`, `/api/rooms` | Dropdown options | 200 + array | 500 |
| GET | `/api/students/lookup?barcode=` | Find a student by barcode (kiosk) | 200 | 400, 404 |
| GET | `/api/students/:id/photo` | Latest verified student photo | 200 | 404 |
| POST / PUT / DELETE | `/api/students`, `/api/students/:id` | Administration | 201 / 200 / 204 | 400, 404, 409 |
| POST | `/api/schedules` | Administration | 201 | 400 |
| GET | `/api/schedules/:id/report?date=` | Instructor report; students with no record that day are Absent | 200 | 400, 404 |
| GET | `/api/dashboard` | Counts and today's latest records | 200 | 500 |

## Project structure

```
classverify/
├── client/                 React (Vite) front end
│   ├── src/
│   │   ├── api.js          every fetch call lives here
│   │   ├── validate.js     validation rules shared with the server
│   │   ├── components.jsx  shared components (Load, Msg, ConfirmDialog, ...)
│   │   ├── hooks.js
│   │   └── pages/          Dashboard, Attendance, AttendanceDetail, AttendanceForm,
│   │                       Checkin, Instructor, Admin
│   ├── vercel.json         keeps deep links working after a refresh
│   └── .env.example
├── server/                 Express API
│   ├── index.js            app setup, CORS, error handling, Vercel export
│   ├── db.js               pg connection pool
│   ├── helpers.js          HttpError, checkId, route wrapper
│   ├── validate.js         validation rules
│   ├── routes/             attendance.js (major table), lookups.js
│   └── .env.example
├── database/
│   ├── db_project.sql      original MySQL database from the Database project
│   ├── supabase_schema.sql converted PostgreSQL schema
│   └── supabase_seed.sql   sample data (also resets ID counters)
└── docs/                   screenshots
```

## Run locally

1. Set up Supabase (see **Hosting** below) and copy the pooler URI. For a quick local test you can use any local PostgreSQL instead; SSL is skipped for `localhost`.
2. **Server:** `cd server && cp .env.example .env`, fill in `DATABASE_URL`, then `npm install && npm run dev` (runs at http://localhost:3000).
3. **Client:** `cd client && cp .env.example .env`, then `npm install && npm run dev` (runs at http://localhost:5173).

The webcam needs `localhost` or HTTPS (the Vercel URL is HTTPS) and the browser's camera permission.

## Environment variables

| Where | Name | Meaning |
|---|---|---|
| `server/.env` | `DATABASE_URL` | Supabase transaction pooler URI (**secret**) |
| `server/.env` | `CLIENT_URL` | React site URL allowed by CORS |
| `server/.env` | `PORT` | Local port (3000) |
| `client/.env` | `VITE_API_URL` | API base URL, no `/api` and no trailing slash |

`.env` files are git-ignored. Only `.env.example` files (with no real values) are committed.

## Hosting (Vercel + Supabase)

1. **Supabase:** create a new project in the Singapore region. Click **Connect → Transaction pooler** (port 6543), copy the URI and insert your database password. Use a password that is not used anywhere else.
2. In the **SQL Editor**, run `database/supabase_schema.sql`, then `database/supabase_seed.sql` (it also resets the ID counter).
3. **Vercel (server):** import the repo, set Root Directory to `server`, add `DATABASE_URL`, deploy. Open `/api/students` to confirm rows come back as JSON.
4. **Vercel (client):** import the same repo, set Root Directory to `client`, add `VITE_API_URL` (the server URL), deploy.
5. In the server project, add `CLIENT_URL` (the client URL) and redeploy. `client/vercel.json` keeps deep links such as `/attendance/3` working after a refresh.
6. Test every page on the live site. Supabase pauses free projects after a week of low activity, so check the dashboard before the defense and click **Resume project** if needed.

## Changes from the Database project

- **MySQL → PostgreSQL:** `AUTO_INCREMENT` → `SERIAL`, `ENUM` → `VARCHAR` + `CHECK`, `TIMESTAMP` → `TIMESTAMPTZ` (so Philippine time displays correctly wherever the server runs), names converted to lowercase snake_case, engine and charset options removed.
- **Photos moved into the database.** The PHP demo saved image files in `uploads/` and stored the path in `Photo_URL`. Vercel's disk does not persist between requests, so `attendance_log.photo_data` and `student.photo_data` now hold the (small) image itself, and the API serves it at `/api/attendance/:id/photo`. `Photo_URL` was removed from both tables.
- **`attendance_log` gained** `remarks`, `created_at` and `updated_at`, so the table has 5+ editable columns and an audit trail. `photo_data` is optional so staff can add a record without a camera.
- **Added a unique rule** on (`student_id`, `schedule_id`, scan day). The PHP version meant to block double check-ins but never sent its reply. A class meets every week, so the rule is per day instead of per schedule forever.
- **Absent logic:** the PHP rule (registered students with no log) is now computed per day by `/api/schedules/:id/report`.
- **Logic moved from PHP into Express:** the Present/Late 15-minute rule, the duplicate check, validation, and updating the student's latest verified photo.

## Requirement map

**Functional**
- FR1–FR3: `Attendance`, `AttendanceDetail`
- FR4–FR5: `AttendanceForm`
- FR6: `ConfirmDialog`
- FR7: `validate.js`, shared by browser and server
- FR8: `Load`, `Msg` and empty states
- FR9: responsive CSS (cards under 620 px, checked at 360 px)
- FR10: labelled inputs, native `<dialog>`, keyboard-usable forms

**Security**
- SR1: `$1, $2…` placeholders in `server/routes/*`
- SR2: `.env` ignored, `.env.example` committed
- SR3: `validateAttendance`, `validateStudent`, `validateSchedule` run on every POST and PUT
- SR4: no `dangerouslySetInnerHTML`
- SR5: generic 500 message to the user, details only in `console.error`
- SR6: `checkId()` runs before any SQL
- SR7: a dedicated Supabase password, not a personal one

## Not built

- There is no login (the original demo had none).
- The proposal's instructor step (scan the instructor's ID and verify their face before the class opens) is not in this version.

## Screenshots

| List (desktop) | List (360 px) | Add form (360 px) |
|---|---|---|
| ![List on desktop](docs/list-desktop.png) | ![List on mobile](docs/list-mobile-360.png) | ![Add form on mobile](docs/form-mobile-360.png) |
