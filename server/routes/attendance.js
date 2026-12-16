import { Router } from "express";
import { pool } from "../db.js";
import { HttpError, attendanceStatus, bad, checkId, h } from "../helpers.js";
import { STATUSES, parseManila, validateAttendance } from "../validate.js";

// Major table: attendance_log (5 CRUD routes + photo)
const r = Router();
const t = v => String(v ?? "").trim();

// Joined columns the list and detail pages show: names instead of IDs (FR1). photo_data itself is never listed.
const SELECT = `
  SELECT a.log_id, a.student_id, st.student_name, st.section, a.schedule_id, sc.subject_code, sc.time_start,
         sc.room_no, rm.building_name, i.instructor_name,
         a.scan_time, to_char(a.scan_time AT TIME ZONE 'Asia/Manila', 'YYYY-MM-DD"T"HH24:MI') AS scan_local,
         a.attendance_status, a.remarks, (a.photo_data IS NOT NULL) AS has_photo, a.created_at, a.updated_at
    FROM attendance_log a
    JOIN student st ON st.student_id = a.student_id
    JOIN schedule sc ON sc.schedule_id = a.schedule_id
    LEFT JOIN room rm ON rm.room_no = sc.room_no
    LEFT JOIN instructor i ON i.instructor_id = sc.instructor_id`;

const one = async id => (await pool.query(SELECT + " WHERE a.log_id = $1", [id])).rows[0];

// Turn database constraint errors into friendly 400s
function friendly(err) {
  if (err.code === "23505") return bad({ dup: "This student already has an attendance record for this schedule today." });
  if (err.code === "23503") return bad({ fk: "Choose a valid student and schedule." });
  return err;
}

// GET /api/attendance?q=&status=&schedule_id=  newest first
r.get("/", h(async (req, res) => {
  const q = t(req.query.q), status = t(req.query.status), schedule = t(req.query.schedule_id);
  const where = [], vals = [];
  if (q) {
    vals.push(`%${q}%`);
    where.push(`(st.student_name ILIKE $${vals.length} OR a.student_id ILIKE $${vals.length} OR sc.subject_code ILIKE $${vals.length} OR a.remarks ILIKE $${vals.length})`);
  }
  if (STATUSES.includes(status)) { vals.push(status); where.push(`a.attendance_status = $${vals.length}`); }
  if (schedule) { vals.push(schedule); where.push(`a.schedule_id = $${vals.length}`); }
  const { rows } = await pool.query(SELECT + (where.length ? " WHERE " + where.join(" AND ") : "") + " ORDER BY a.scan_time DESC, a.log_id DESC", vals);
  res.json(rows);
}));

// GET /api/attendance/:id
r.get("/:id", h(async (req, res) => {
  checkId(req.params.id);
  const row = await one(req.params.id);
  if (!row) throw new HttpError(404, "Record not found");
  res.json(row);
}));

// GET /api/attendance/:id/photo → the stored image
r.get("/:id/photo", h(async (req, res) => {
  checkId(req.params.id);
  const { rows } = await pool.query("SELECT photo_data FROM attendance_log WHERE log_id = $1", [req.params.id]);
  sendPhoto(res, rows[0]?.photo_data);
}));

export function sendPhoto(res, dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl || "");
  if (!m) throw new HttpError(404, "No photo");
  res.set({ "Content-Type": m[1], "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" }).send(Buffer.from(m[2], "base64"));
}

// POST /api/attendance  (Add form and kiosk check-in). Status and scan time are optional: the API fills them in.
r.post("/", h(async (req, res) => {
  const b = req.body ?? {}, errs = validateAttendance(b);
  if (Object.keys(errs).length) throw bad(errs);
  const sched = (await pool.query("SELECT time_start FROM schedule WHERE schedule_id = $1", [t(b.schedule_id)])).rows[0];
  if (!sched) throw bad({ schedule_id: "Choose a valid schedule." });
  const scanned = t(b.scan_time) ? parseManila(b.scan_time) : new Date();
  const status = t(b.attendance_status) || attendanceStatus(sched.time_start, scanned);
  const photo = b.photo_data || null;

  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const { rows } = await c.query(
      `INSERT INTO attendance_log (student_id, schedule_id, scan_time, attendance_status, remarks, photo_data)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING log_id`,
      [t(b.student_id), t(b.schedule_id), scanned.toISOString(), status, t(b.remarks) || null, photo]);
    // The newest verified photo also becomes the student's registered photo
    if (photo) await c.query("UPDATE student SET photo_data = $1 WHERE student_id = $2", [photo, t(b.student_id)]);
    await c.query("COMMIT");
    res.status(201).json(await one(rows[0].log_id));
  } catch (err) { await c.query("ROLLBACK"); throw friendly(err); }
  finally { c.release(); }
}));

// PUT /api/attendance/:id  (photo_data omitted = keep the current photo)
r.put("/:id", h(async (req, res) => {
  checkId(req.params.id);
  const b = req.body ?? {}, errs = validateAttendance(b, { requireStatus: true });
  if (Object.keys(errs).length) throw bad(errs);
  let out;
  try {
    out = await pool.query(
      `UPDATE attendance_log
          SET student_id = $1, schedule_id = $2, scan_time = $3, attendance_status = $4, remarks = $5,
              photo_data = COALESCE($6, photo_data), updated_at = NOW()
        WHERE log_id = $7`,
      [t(b.student_id), t(b.schedule_id), parseManila(b.scan_time).toISOString(), b.attendance_status, t(b.remarks) || null, b.photo_data || null, req.params.id]);
  } catch (err) { throw friendly(err); }
  if (out.rowCount === 0) throw new HttpError(404, "Record not found");
  res.json(await one(req.params.id));
}));

// DELETE /api/attendance/:id
r.delete("/:id", h(async (req, res) => {
  checkId(req.params.id);
  const out = await pool.query("DELETE FROM attendance_log WHERE log_id = $1", [req.params.id]);
  if (out.rowCount === 0) throw new HttpError(404, "Record not found");
  res.status(204).end();
}));

export default r;
