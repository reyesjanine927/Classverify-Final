import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { ConfirmDialog, Load, Msg, Pill } from "../components.jsx";
import { fmt, fmtTime, useDebounced, useLoad } from "../hooks.js";
import { STATUSES } from "../validate.js";

const NONE = { q: "", status: "", schedule_id: "" }, PER = 8;

function Actions({ r, onDelete }) {
  return (
    <>
      <Link className="button sm" to={`/attendance/${r.log_id}`}>View</Link>
      <Link className="button sm" to={`/attendance/${r.log_id}/edit`}>Edit</Link>
      <button className="button sm danger" onClick={() => onDelete(r)}>Delete</button>
    </>
  );
}

// Attendance records (list): search, filters, paging, empty states, View / Edit / Delete on every row
export default function Attendance() {
  const loc = useLocation(), nav = useNavigate();
  const [filters, setFilters] = useState(NONE), [page, setPage] = useState(1);
  const [ok, setOk] = useState(loc.state?.msg || ""), [err, setErr] = useState(""), [target, setTarget] = useState(null);
  const applied = useDebounced(filters);
  const schedules = useLoad(() => api.schedules(), []);
  const q = useLoad(() => api.attendance(Object.fromEntries(Object.entries(applied).filter(([, v]) => v))), [applied]);
  useEffect(() => { if (loc.state?.msg) nav(loc.pathname, { replace: true, state: null }); }, []); // eslint-disable-line
  const set = e => { setFilters({ ...filters, [e.target.name]: e.target.value }); setPage(1); };

  async function confirmDelete() {
    const r = target; setTarget(null);
    try { await api.deleteRecord(r.log_id); setErr(""); setOk(`Record #${r.log_id} deleted.`); q.reload(); }
    catch (e) { setOk(""); setErr(e.error || "Could not delete the record."); }
  }

  const filtered = Object.values(filters).some(Boolean);
  return (
    <>
      <header><div><p className="eyebrow">RECORDS</p><h1>Attendance records</h1><p className="muted">Search, review, correct and remove attendance logs.</p></div></header>
      <Msg ok={ok} error={err} />
      <div className="toolbar filters">
        <label className="f grow">Search<input name="q" value={filters.q} onChange={set} placeholder="Student, ID, subject or remarks" /></label>
        <label className="f">Status<select name="status" value={filters.status} onChange={set}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label className="f">Schedule<select name="schedule_id" value={filters.schedule_id} onChange={set}><option value="">All schedules</option>{(schedules.data || []).map(s => <option key={s.schedule_id} value={s.schedule_id}>{s.subject_code} · {s.schedule_id}</option>)}</select></label>
        <Link className="button primary" to="/attendance/new">+ Add record</Link>
      </div>
      <section className="panel">
        <Load q={q}>{rows => {
          if (!rows.length) return filtered
            ? <div className="emptybox"><h3>No records match your filters.</h3><button className="button" onClick={() => setFilters(NONE)}>Clear filters</button></div>
            : <div className="emptybox"><h3>No attendance records yet.</h3><Link className="button primary" to="/attendance/new">+ Add the first record</Link></div>;
          const pages = Math.ceil(rows.length / PER), p = Math.min(page, pages), sl = rows.slice((p - 1) * PER, p * PER);
          return (
            <>
              <div className="tablewrap desk"><table>
                <thead><tr><th>ID</th><th>Student</th><th>Schedule</th><th>Scanned</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{sl.map(r => (
                  <tr key={r.log_id}>
                    <td><Link className="lnk" to={`/attendance/${r.log_id}`}>#{r.log_id}</Link></td>
                    <td>{r.student_name}<small className="sub">{r.student_id}</small></td>
                    <td>{r.subject_code} · {r.schedule_id}<small className="sub">{fmtTime(r.time_start)}{r.room_no ? ` · ${r.room_no}` : ""}</small></td>
                    <td>{fmt(r.scan_time)}</td><td><Pill value={r.attendance_status} /></td><td className="nowrap"><Actions r={r} onDelete={setTarget} /></td>
                  </tr>
                ))}</tbody>
              </table></div>
              <div className="cards">{sl.map(r => (
                <article className="rcard" key={r.log_id}>
                  <div className="rhead"><Link className="lnk" to={`/attendance/${r.log_id}`}>#{r.log_id} · {r.student_name}</Link><Pill value={r.attendance_status} /></div>
                  <p>{r.subject_code} · {r.schedule_id}</p><p className="muted">{fmt(r.scan_time)}</p>
                  <div className="actions"><Actions r={r} onDelete={setTarget} /></div>
                </article>
              ))}</div>
              <div className="pager">
                <button className="button sm" disabled={p <= 1} onClick={() => setPage(p - 1)}>← Previous</button>
                <span>Page {p} of {pages} · {rows.length} record{rows.length === 1 ? "" : "s"}</span>
                <button className="button sm" disabled={p >= pages} onClick={() => setPage(p + 1)}>Next →</button>
              </div>
            </>
          );
        }}</Load>
      </section>
      <ConfirmDialog open={!!target} text={target ? `Delete attendance record #${target.log_id} for ${target.student_name}? This cannot be undone.` : ""} onYes={confirmDelete} onNo={() => setTarget(null)} />
    </>
  );
}
