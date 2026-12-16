import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, attendancePhoto } from "../api.js";
import { Field, Load, Msg, PhotoCapture } from "../components.jsx";
import { fmtTime, nowLocal, useLoad } from "../hooks.js";
import { STATUSES, validateAttendance } from "../validate.js";

// One form for Add (FR4) and Edit (FR5, pre-filled). The same rules run here and on the API (FR7).
export default function AttendanceForm() {
  const { id } = useParams(), nav = useNavigate(), editing = !!id;
  const students = useLoad(() => api.students(), []);
  const schedules = useLoad(() => api.schedules(), []);
  const existing = useLoad(() => (editing ? api.record(id) : Promise.resolve(null)), [id]);
  const [f, setF] = useState({ student_id: "", schedule_id: "", scan_time: nowLocal(), attendance_status: "", remarks: "" });
  const [photo, setPhoto] = useState(""), [errs, setErrs] = useState({}), [err, setErr] = useState(""), [busy, setBusy] = useState(false);

  useEffect(() => {
    const r = existing.data;
    if (r) setF({ student_id: r.student_id, schedule_id: r.schedule_id, scan_time: r.scan_local, attendance_status: r.attendance_status, remarks: r.remarks || "" });
  }, [existing.data]);
  const set = e => setF({ ...f, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr("");
    const body = { ...f, ...(photo ? { photo_data: photo } : {}) };
    const v = validateAttendance(body, { requireStatus: editing }); setErrs(v);
    if (Object.keys(v).length) return setErr("Please fix the highlighted fields.");
    setBusy(true);
    try {
      const saved = editing ? await api.updateRecord(id, body) : await api.createRecord(body);
      nav("/attendance", { state: { msg: editing ? `Record #${saved.log_id} updated.` : `Record #${saved.log_id} added for ${saved.student_name}.` } });
    } catch (x) { setErr(x.errors ? x.errors.join(" ") : x.error || "Could not save the record."); }
    setBusy(false);
  }
  if (editing && existing.status === 404) return <div className="emptybox"><h3>Record not found</h3><Link className="button primary" to="/attendance">Back to records</Link></div>;

  return (
    <>
      <header><div><p className="eyebrow">{editing ? `EDIT RECORD #${id}` : "NEW RECORD"}</p><h1>{editing ? "Edit attendance" : "Add attendance"}</h1>
        <p className="muted">{editing ? "Correct the details or retake the photo." : "Leave the status on Auto and the API picks Present or Late from the schedule time."}</p></div>
        <Link className="textlink" to="/attendance">← Back to records</Link></header>
      <Load q={editing ? existing : { data: {}, loading: false, error: "" }}>{() => (
        <form className="panel formstack" onSubmit={submit} noValidate>
          <Msg error={err} />
          <Field name="student_id" label="Student *" error={errs.student_id}>
            <select id="student_id" name="student_id" value={f.student_id} onChange={set} aria-invalid={!!errs.student_id}>
              <option value="">Choose a student</option>{(students.data || []).map(s => <option key={s.student_id} value={s.student_id}>{s.student_name} ({s.student_id})</option>)}
            </select>
          </Field>
          <Field name="schedule_id" label="Class schedule *" error={errs.schedule_id}>
            <select id="schedule_id" name="schedule_id" value={f.schedule_id} onChange={set} aria-invalid={!!errs.schedule_id}>
              <option value="">Choose a schedule</option>{(schedules.data || []).map(s => <option key={s.schedule_id} value={s.schedule_id}>{s.subject_code} · {s.schedule_id} · {fmtTime(s.time_start)}</option>)}
            </select>
          </Field>
          <Field name="scan_time" label="Scan date and time (Philippine time) *" error={errs.scan_time}>
            <input id="scan_time" name="scan_time" type="datetime-local" value={f.scan_time} onChange={set} aria-invalid={!!errs.scan_time} />
          </Field>
          <Field name="attendance_status" label={editing ? "Status *" : "Status"} error={errs.attendance_status}>
            <select id="attendance_status" name="attendance_status" value={f.attendance_status} onChange={set}>
              {!editing && <option value="">Auto (Present or Late by schedule time)</option>}{editing && <option value="">Choose a status</option>}
              {STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field name="remarks" label="Remarks" error={errs.remarks}>
            <input id="remarks" name="remarks" value={f.remarks} onChange={set} maxLength={300} placeholder="Optional note" />
          </Field>
          <div className="f"><b className="lbl">Photo proof (optional)</b>
            <PhotoCapture value={photo} onChange={setPhoto} onError={setErr} current={editing && existing.data?.has_photo ? attendancePhoto(id, existing.data.updated_at) : ""} />
            {errs.photo_data && <div className="fe" role="alert">! {errs.photo_data}</div>}
          </div>
          <div className="actions"><Link className="button" to="/attendance">Cancel</Link><button className="button primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add record"}</button></div>
        </form>
      )}</Load>
    </>
  );
}
