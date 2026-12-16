import { Link } from "react-router-dom";
import { api } from "../api.js";
import { Load, Pill } from "../components.jsx";
import { fmt, useLoad } from "../hooks.js";

export default function Dashboard() {
  const q = useLoad(() => api.dashboard(), []);
  return (
    <>
      <header>
        <div><p className="eyebrow">OVERVIEW</p><h1>Dashboard</h1><p className="muted">Monitor classroom attendance and system activity.</p></div>
        <Link className="button primary" to="/checkin">＋ New Check-in</Link>
      </header>
      <Load q={q}>{d => (
        <>
          <section className="stats">
            <article className="stat"><span>Total Students</span><strong>{d.students}</strong><small>Registered students</small></article>
            <article className="stat"><span>Schedules</span><strong>{d.schedules}</strong><small>Available classes</small></article>
            <article className="stat"><span>Present Today</span><strong>{d.present}</strong><small>Recorded check-ins</small></article>
            <article className="stat"><span>Late Today</span><strong>{d.late}</strong><small>Late check-ins</small></article>
          </section>
          <section className="panel">
            <div className="panelhead">
              <div><h2>Today's attendance</h2><p className="muted">Latest attendance records from the database.</p></div>
              <Link className="textlink" to="/attendance">View all records →</Link>
            </div>
            {d.recent.length === 0 ? <p className="empty">No attendance records today yet.</p> : (
              <div className="tablewrap"><table>
                <thead><tr><th>Student</th><th>Student ID</th><th>Schedule</th><th>Time</th><th>Status</th></tr></thead>
                <tbody>{d.recent.map(x => (
                  <tr key={x.log_id}><td><Link className="lnk" to={`/attendance/${x.log_id}`}>{x.student_name}</Link></td><td>{x.student_id}</td><td>{x.schedule_id}</td><td>{fmt(x.scan_time)}</td><td><Pill value={x.attendance_status} /></td></tr>
                ))}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}</Load>
      <p className="notice">Live database mode · React + Express + PostgreSQL (Supabase)</p>
    </>
  );
}
