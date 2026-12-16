// Shared rules: the same file is used in the browser (client/src/validate.js) and on the server (SR3).
export const STATUSES = ["Present", "Late", "Absent"];
const s = v => String(v ?? "").trim();
const longer = (v, n) => s(v).length > n;
const LOCAL = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(:\d{2})?$/;

// Date picker values (YYYY-MM-DDTHH:mm) are Philippine time. Returns a Date, or null when invalid.
export function parseManila(v) {
  const m = LOCAL.exec(s(v));
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}${m[6] || ":00"}+08:00`);
  if (Number.isNaN(d.getTime())) return null;
  // Round trip: reject rolled-over dates such as Feb 31
  const back = new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 16);
  return back === `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` ? d : null;
}
export const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(s(v)) && new Date(s(v) + "T00:00:00Z").toISOString().slice(0, 10) === s(v);

// requireStatus: Edit must send a status; Add may leave it empty so the API decides Present/Late from the schedule time.
export function validateAttendance(b = {}, { requireStatus = false } = {}) {
  const e = {};
  if (!s(b.student_id)) e.student_id = "Choose a student.";
  else if (longer(b.student_id, 20)) e.student_id = "Invalid student.";
  if (!s(b.schedule_id)) e.schedule_id = "Choose a class schedule.";
  else if (longer(b.schedule_id, 20)) e.schedule_id = "Invalid schedule.";
  if (s(b.scan_time) || requireStatus) {
    const d = parseManila(b.scan_time);
    if (!d) e.scan_time = "Enter a valid date and time.";
    else if (d.getTime() > Date.now() + 5 * 60 * 1000) e.scan_time = "Scan time cannot be in the future.";
  }
  if (!s(b.attendance_status)) { if (requireStatus) e.attendance_status = "Choose a status."; }
  else if (!STATUSES.includes(b.attendance_status)) e.attendance_status = "Status must be Present, Late or Absent.";
  if (longer(b.remarks, 255)) e.remarks = "Remarks must be 255 characters or fewer.";
  if (b.photo_data && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo_data) || b.photo_data.length > 400000)) e.photo_data = "Photo must be a JPG, PNG or WEBP image under 300 KB. Capture it again.";
  return e;
}

export function validateStudent(b = {}, { creating = true } = {}) {
  const e = {};
  if (creating) {
    if (!s(b.student_id)) e.student_id = "Student ID is required.";
    else if (longer(b.student_id, 20)) e.student_id = "Student ID must be 20 characters or fewer.";
  }
  if (!s(b.barcode)) e.barcode = "Barcode is required.";
  else if (longer(b.barcode, 50)) e.barcode = "Barcode must be 50 characters or fewer.";
  if (!s(b.student_name)) e.student_name = "Student name is required.";
  else if (longer(b.student_name, 100)) e.student_name = "Name must be 100 characters or fewer.";
  if (longer(b.section, 20)) e.section = "Section must be 20 characters or fewer.";
  return e;
}

export function validateSchedule(b = {}) {
  const e = {};
  if (!s(b.schedule_id)) e.schedule_id = "Schedule ID is required.";
  else if (longer(b.schedule_id, 20)) e.schedule_id = "Schedule ID must be 20 characters or fewer.";
  if (!s(b.subject_code)) e.subject_code = "Subject code is required.";
  else if (longer(b.subject_code, 20)) e.subject_code = "Subject code must be 20 characters or fewer.";
  if (!s(b.time_start)) e.time_start = "Start time is required.";
  else if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s(b.time_start))) e.time_start = "Enter a valid start time.";
  return e;
}
