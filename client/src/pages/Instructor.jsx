import { useState } from "react";
import { Link } from "react-router-dom";
import { api, attendancePhoto } from "../api.js";
import { Load, Photo, Pill } from "../components.jsx";
import { fmt, fmtTime, today, useLoad } from "../hooks.js";

export default function Instructor() {
  const schedules = useLoad(() => api.schedules(), []);
  const [picked, setPicked] = useState(""), [date, setDate] = useState(today());
  const id = picked || schedules.data?.[0]?.schedule_id || "";
  const rep = useLoad(() => (id && date ? api.report(id, date) : Promise.resolve(null)), [id, date]);

  return (
    <>
      <header><div><p className="eyebrow">INSTRUCTOR PORTAL</p><h1>Attendance Monitoring</h1><p className="muted">Review check-ins and identify students who are absent.</p></div></header>
      <section className="panel">
        <div className="toolbar">
          <div><h2>Class attendance</h2><p className="muted">Choose a schedule and a day.</p></div>
          <div className="pickers">
            <select aria-label="Class schedule" value={id} onChange={e => setPicked(e.target.value)}>
              {(schedules.data || []).map(s => <option key={s.schedule_id} value={s.schedule_id}>{s.subject_code} · {s.schedule_id} · {fmtTime(s.time_start)}</option>)}
            </select>
            <input aria-label="Date" type="date" value={date} max={today()} onChange={e => e.target.value && setDate(e.target.value)} />
          </div>
        </div>
        <Load q={schedules}>{list => !list.length ? <p className="empty">No schedules yet. Add one in Administration.</p> : (
          <Load q={rep}>{a => !a ? null : (
            <>
              <div className="stats compact">
                <article className="stat"><span>Present</span><strong>{a.summary.Present}</strong></article>
                <article className="stat"><span>Late</span><strong>{a.summary.Late}</strong></article>
                <article className="stat"><span>Absent</span><strong>{a.summary.Absent}</strong></article>
              </div>
              {a.rows.length === 0 ? <p className="empty">No students found.</p> : (
                <div className="tablewrap"><table>
                  <thead><tr><th>Photo proof</th><th>Student</th><th>Student ID</th><th>Section</th><th>Time scanned</th><th>Status</th></tr></thead>
                  <tbody>{a.rows.map(x => (
                    <tr key={x.student_id}>
                      <td>{x.has_photo ? <Link to={`/attendance/${x.log_id}`}><Photo src={attendancePhoto(x.log_id)} alt={`Check-in photo of ${x.student_name}`} /></Link> : "—"}</td>
                      <td>{x.student_name}</td><td>{x.student_id}</td><td>{x.section || "—"}</td><td>{fmt(x.scan_time)}</td><td><Pill value={x.attendance_status} /></td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </>
          )}</Load>
        )}</Load>
      </section>
      <p className="notice">Absent students are registered students with no attendance record for the chosen schedule and day.</p>
    </>
  );
}
