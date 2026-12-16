import { Router } from "express";
import { pool } from "../db.js";
import { HttpError, bad, checkId, h } from "../helpers.js";
import { isDay, validateSchedule, validateStudent } from "../validate.js";
import { sendPhoto } from "./attendance.js";

// Lookup tables (read only for the grading) plus the Administration, Instructor and Dashboard pages.
const r = Router();
const t = v => String(v ?? "").trim();
const dup = (err, msg) => (err.code === "23505" ? bad({ dup: msg }) : err.code === "23503" ? bad({ fk: "Check the room and instructor." }) : err);

// ---- Students
r.get("/students", h(async (req, res) => {
  const { rows } = await pool.query("SELECT student_id, barcode, student_name, section, (photo_data IS NOT NULL) AS has_photo FROM student ORDER BY student_name");
  res.json(rows);
}));
r.get("/students/lookup", h(async (req, res) => {
  const barcode = t(req.query.barcode);
  if (!barcode) throw new HttpError(400, "Enter a barcode first.");
  const { rows } = await pool.query("SELECT student_id, barcode, student_name, section, (photo_data IS NOT NULL) AS has_photo FROM student WHERE barcode = $1", [barcode]);
  if (!rows[0]) throw new HttpError(404, "No student matches this barcode.");
  res.json(rows[0]);
}));
r.get("/students/:id/photo", h(async (req, res) => {
  const { rows } = await pool.query("SELECT photo_data FROM student WHERE student_id = $1", [req.params.id]);
  sendPhoto(res, rows[0]?.photo_data);
}));
r.post("/students", h(async (req, res) => {
  const b = req.body ?? {}, errs = validateStudent(b);
  if (Object.keys(errs).length) throw bad(errs);
  try {
    await pool.query("INSERT INTO student (student_id, barcode, student_name, section) VALUES ($1, $2, $3, $4)", [t(b.student_id), t(b.barcode), t(b.student_name), t(b.section) || null]);
  } catch (err) { throw dup(err, "That student ID or barcode is already registered."); }
  res.status(201).json({ message: "Student added." });
}));
r.put("/students/:id", h(async (req, res) => {
  const b = req.body ?? {}, errs = validateStudent(b, { creating: false });
  if (Object.keys(errs).length) throw bad(errs);
  let out;
  try {
    out = await pool.query("UPDATE student SET barcode = $1, student_name = $2, section = $3 WHERE student_id = $4", [t(b.barcode), t(b.student_name), t(b.section) || null, req.params.id]);
  } catch (err) { throw dup(err, "That barcode already belongs to another student."); }
  if (out.rowCount === 0) throw new HttpError(404, "Student not found.");
  res.json({ message: "Student updated." });
}));
r.delete("/students/:id", h(async (req, res) => {
  let out;
  try { out = await pool.query("DELETE FROM student WHERE student_id = $1", [req.params.id]); }
  catch (err) {
    if (err.code === "23503") throw new HttpError(409, "Cannot delete this student while attendance records reference them.");
    throw err;
  }
  if (out.rowCount === 0) throw new HttpError(404, "Student not found.");
  res.status(204).end();
}));

// ---- Schedules, instructors, rooms
r.get("/schedules", h(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT s.schedule_id, s.subject_code, s.time_start, s.room_no, s.instructor_id, i.instructor_name, r.building_name
       FROM schedule s LEFT JOIN instructor i ON i.instructor_id = s.instructor_id LEFT JOIN room r ON r.room_no = s.room_no
      ORDER BY s.time_start, s.schedule_id`);
  res.json(rows);
}));
r.post("/schedules", h(async (req, res) => {
  const b = req.body ?? {}, errs = validateSchedule(b);
  if (Object.keys(errs).length) throw bad(errs);
  try {
    await pool.query("INSERT INTO schedule (schedule_id, subject_code, time_start, room_no, instructor_id) VALUES ($1, $2, $3, $4, $5)",
      [t(b.schedule_id), t(b.subject_code), t(b.time_start), t(b.room_no) || null, t(b.instructor_id) || null]);
  } catch (err) { throw dup(err, "That schedule ID already exists."); }
  res.status(201).json({ message: "Schedule added." });
}));
r.get("/instructors", h(async (req, res) => res.json((await pool.query("SELECT instructor_id, instructor_name FROM instructor ORDER BY instructor_name")).rows)));
r.get("/rooms", h(async (req, res) => res.json((await pool.query("SELECT room_no, building_name FROM room ORDER BY room_no")).rows)));

// ---- Instructor report: one schedule on one day. Registered students with no record that day are Absent.
r.get("/schedules/:id/report", h(async (req, res) => {
  const date = t(req.query.date) || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  if (!isDay(date)) throw bad({ date: "Enter a valid date." });
  const sched = (await pool.query("SELECT schedule_id, subject_code, time_start FROM schedule WHERE schedule_id = $1", [req.params.id])).rows[0];
  if (!sched) throw new HttpError(404, "Schedule not found.");
  const day = "(a.scan_time AT TIME ZONE 'Asia/Manila')::date = $2::date";
  const logs = (await pool.query(
    `SELECT a.log_id, a.student_id, st.student_name, st.section, a.scan_time, a.attendance_status, (a.photo_data IS NOT NULL) AS has_photo
       FROM attendance_log a JOIN student st ON st.student_id = a.student_id
      WHERE a.schedule_id = $1 AND ${day} ORDER BY a.scan_time DESC`, [req.params.id, date])).rows;
  const absent = (await pool.query(
    `SELECT st.student_id, st.student_name, st.section FROM student st
      WHERE NOT EXISTS (SELECT 1 FROM attendance_log a WHERE a.student_id = st.student_id AND a.schedule_id = $1 AND ${day})
      ORDER BY st.student_name`, [req.params.id, date])).rows;
  const rows = [...logs, ...absent.map(s => ({ ...s, log_id: null, scan_time: null, has_photo: false, attendance_status: "Absent" }))];
  const count = s => rows.filter(x => x.attendance_status === s).length;
  res.json({ schedule: sched, date, summary: { Present: count("Present"), Late: count("Late"), Absent: count("Absent") }, rows });
}));

// ---- Dashboard: today's counts (Asia/Manila day)
r.get("/dashboard", h(async (req, res) => {
  const counts = (await pool.query("SELECT (SELECT COUNT(*) FROM student)::int AS students, (SELECT COUNT(*) FROM schedule)::int AS schedules")).rows[0];
  const today = (await pool.query(
    `SELECT a.log_id, st.student_name, a.student_id, a.schedule_id, a.scan_time, a.attendance_status
       FROM attendance_log a JOIN student st ON st.student_id = a.student_id
      WHERE (a.scan_time AT TIME ZONE 'Asia/Manila')::date = (NOW() AT TIME ZONE 'Asia/Manila')::date
      ORDER BY a.scan_time DESC`)).rows;
  res.json({ ...counts, present: today.filter(x => x.attendance_status === "Present").length, late: today.filter(x => x.attendance_status === "Late").length, recent: today.slice(0, 8) });
}));

export default r;
