import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, attendancePhoto } from "../api.js";
import { ConfirmDialog, Load, Msg, Photo, Pill } from "../components.jsx";
import { fmt, fmtTime, useLoad } from "../hooks.js";

// One record with every column (FR3). A missing ID shows a friendly message.
export default function AttendanceDetail() {
  const { id } = useParams(), nav = useNavigate();
  const q = useLoad(() => api.record(id), [id]);
  const [ask, setAsk] = useState(false), [err, setErr] = useState("");

  async function remove() {
    setAsk(false);
    try { await api.deleteRecord(id); nav("/attendance", { state: { msg: `Record #${id} deleted.` } }); }
    catch (e) { setErr(e.error || "Could not delete the record."); }
  }
  if (q.status === 404) return <div className="emptybox"><h3>Record not found</h3><p>It may have been deleted.</p><Link className="button primary" to="/attendance">Back to records</Link></div>;

  return (
    <>
      <header><div><p className="eyebrow">RECORD #{id}</p><h1>Attendance record</h1></div><Link className="textlink" to="/attendance">← Back to records</Link></header>
      <Msg error={err} />
      <Load q={q}>{r => (
        <section className="panel detail">
          <div className="detailgrid">
            <Photo className="captured big" src={r.has_photo ? attendancePhoto(r.log_id, r.updated_at) : ""} alt={r.has_photo ? `Photo proof of ${r.student_name}` : "No photo captured"} />
            <dl>
              <dt>Student</dt><dd>{r.student_name} ({r.student_id}){r.section ? ` · ${r.section}` : ""}</dd>
              <dt>Schedule</dt><dd>{r.subject_code} · {r.schedule_id} · starts {fmtTime(r.time_start)}</dd>
              <dt>Room</dt><dd>{r.room_no ? `${r.room_no} · ${r.building_name}` : "—"}</dd>
              <dt>Instructor</dt><dd>{r.instructor_name || "—"}</dd>
              <dt>Scanned</dt><dd>{fmt(r.scan_time)}</dd>
              <dt>Status</dt><dd><Pill value={r.attendance_status} /></dd>
              <dt>Remarks</dt><dd>{r.remarks || "—"}</dd>
              <dt>Created</dt><dd>{fmt(r.created_at)}</dd>
              <dt>Last updated</dt><dd>{fmt(r.updated_at)}</dd>
            </dl>
          </div>
          <div className="actions"><Link className="button primary" to={`/attendance/${id}/edit`}>Edit</Link><button className="button danger" onClick={() => setAsk(true)}>Delete</button></div>
        </section>
      )}</Load>
      <ConfirmDialog open={ask} text={`Delete attendance record #${id}? This cannot be undone.`} onYes={remove} onNo={() => setAsk(false)} />
    </>
  );
}
