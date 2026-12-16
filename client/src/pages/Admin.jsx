import { useState } from "react";
import { api, studentPhoto } from "../api.js";
import { ConfirmDialog, Field, FormDialog, Load, Msg, Photo } from "../components.jsx";
import { fmtTime, useLoad } from "../hooks.js";
import { validateSchedule, validateStudent } from "../validate.js";

const NEW_STUDENT = { student_id: "", barcode: "", student_name: "", section: "" };
const NEW_SCHEDULE = { schedule_id: "", subject_code: "", time_start: "", room_no: "", instructor_id: "" };

export default function Admin() {
  const students = useLoad(() => api.students(), []);
  const schedules = useLoad(() => api.schedules(), []);
  const instructors = useLoad(() => api.instructors(), []);
  const rooms = useLoad(() => api.rooms(), []);
  const [ok, setOk] = useState(""), [err, setErr] = useState("");
  const [sForm, setSForm] = useState(NEW_STUDENT), [sErr, setSErr] = useState({});
  const [cForm, setCForm] = useState(NEW_SCHEDULE), [cErr, setCErr] = useState({});
  const [editing, setEditing] = useState(null), [target, setTarget] = useState(null);
  const say = (o = "", e = "") => { setOk(o); setErr(e); };
  const fail = x => say("", x.errors ? x.errors.join(" ") : x.error || "Something went wrong.");

  async function addStudent(e) {
    e.preventDefault();
    const errs = validateStudent(sForm); setSErr(errs);
    if (Object.keys(errs).length) return;
    try { const r = await api.addStudent(sForm); say(r.message); setSForm(NEW_STUDENT); students.reload(); } catch (x) { fail(x); }
  }
  async function addSchedule(e) {
    e.preventDefault();
    const errs = validateSchedule(cForm); setCErr(errs);
    if (Object.keys(errs).length) return;
    try { const r = await api.addSchedule(cForm); say(r.message); setCForm(NEW_SCHEDULE); schedules.reload(); } catch (x) { fail(x); }
  }
  async function saveEdit(data) {
    const errs = validateStudent(data, { creating: false });
    if (Object.keys(errs).length) return Object.values(errs).join(" ");
    const r = await api.updateStudent(editing.student_id, data);
    setEditing(null); say(r.message); students.reload();
  }
  async function confirmDelete() {
    const s = target; setTarget(null);
    try { await api.deleteStudent(s.student_id); say(`Student ${s.student_id} deleted.`); students.reload(); } catch (x) { fail(x); }
  }
  const sSet = e => setSForm({ ...sForm, [e.target.name]: e.target.value });
  const cSet = e => setCForm({ ...cForm, [e.target.name]: e.target.value });

  return (
    <>
      <header><div><p className="eyebrow">SYSTEM MANAGEMENT</p><h1>Administration</h1><p className="muted">Manage student records and class schedules.</p></div></header>
      <Msg ok={ok} error={err} />

      <section className="panel">
        <div className="panelhead"><div><h2>Student records</h2><p className="muted">Add, edit and remove students.</p></div></div>
        <form className="formgrid" onSubmit={addStudent} noValidate>
          <Field name="student_id" label="Student ID *" error={sErr.student_id}><input id="student_id" name="student_id" value={sForm.student_id} onChange={sSet} /></Field>
          <Field name="barcode" label="Barcode *" error={sErr.barcode}><input id="barcode" name="barcode" value={sForm.barcode} onChange={sSet} /></Field>
          <Field name="student_name" label="Full name *" error={sErr.student_name}><input id="student_name" name="student_name" value={sForm.student_name} onChange={sSet} /></Field>
          <Field name="section" label="Section" error={sErr.section}><input id="section" name="section" value={sForm.section} onChange={sSet} /></Field>
          <button className="button primary" type="submit">Add student</button>
        </form>
        <Load q={students}>{rows => rows.length === 0 ? <p className="empty">No students yet.</p> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Photo</th><th>Student ID</th><th>Barcode</th><th>Name</th><th>Section</th><th>Action</th></tr></thead>
            <tbody>{rows.map(x => (
              <tr key={x.student_id}>
                <td><Photo src={x.has_photo ? studentPhoto(x.student_id) : ""} alt={`Photo of ${x.student_name}`} /></td>
                <td>{x.student_id}</td><td>{x.barcode}</td><td>{x.student_name}</td><td>{x.section || "—"}</td>
                <td className="nowrap"><button className="button sm" onClick={() => setEditing(x)}>Edit</button><button className="button sm danger" onClick={() => setTarget(x)}>Delete</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}</Load>
      </section>

      <section className="panel">
        <h2>Class schedules</h2>
        <form className="schedgrid" onSubmit={addSchedule} noValidate>
          <Field name="schedule_id" label="Schedule ID *" error={cErr.schedule_id}><input id="schedule_id" name="schedule_id" value={cForm.schedule_id} onChange={cSet} placeholder="SCH-1004" /></Field>
          <Field name="subject_code" label="Subject code *" error={cErr.subject_code}><input id="subject_code" name="subject_code" value={cForm.subject_code} onChange={cSet} placeholder="IM1" /></Field>
          <Field name="time_start" label="Start time *" error={cErr.time_start}><input id="time_start" name="time_start" type="time" value={cForm.time_start} onChange={cSet} /></Field>
          <Field name="room_no" label="Room"><select id="room_no" name="room_no" value={cForm.room_no} onChange={cSet}><option value="">No room</option>{(rooms.data || []).map(r => <option key={r.room_no} value={r.room_no}>{r.room_no} · {r.building_name}</option>)}</select></Field>
          <Field name="instructor_id" label="Instructor"><select id="instructor_id" name="instructor_id" value={cForm.instructor_id} onChange={cSet}><option value="">No instructor</option>{(instructors.data || []).map(i => <option key={i.instructor_id} value={i.instructor_id}>{i.instructor_name}</option>)}</select></Field>
          <button className="button primary" type="submit">Add schedule</button>
        </form>
        <Load q={schedules}>{rows => rows.length === 0 ? <p className="empty">No schedules yet.</p> : (
          <div className="tablewrap"><table>
            <thead><tr><th>Schedule ID</th><th>Subject</th><th>Start time</th><th>Room</th><th>Instructor</th></tr></thead>
            <tbody>{rows.map(x => (
              <tr key={x.schedule_id}><td>{x.schedule_id}</td><td>{x.subject_code}</td><td>{fmtTime(x.time_start)}</td><td>{x.room_no || "—"}</td><td>{x.instructor_name || "—"}</td></tr>
            ))}</tbody>
          </table></div>
        )}</Load>
      </section>

      <FormDialog open={!!editing} title={`Edit ${editing?.student_id ?? ""}`} onClose={() => setEditing(null)} onSubmit={saveEdit}>
        {editing && <>
          <Field name="e_barcode" label="Barcode *"><input id="e_barcode" name="barcode" defaultValue={editing.barcode} /></Field>
          <Field name="e_name" label="Full name *"><input id="e_name" name="student_name" defaultValue={editing.student_name} /></Field>
          <Field name="e_section" label="Section"><input id="e_section" name="section" defaultValue={editing.section || ""} /></Field>
        </>}
      </FormDialog>
      <ConfirmDialog open={!!target} title="Delete student" text={target ? `Delete student ${target.student_id} (${target.student_name})?` : ""} onYes={confirmDelete} onNo={() => setTarget(null)} />
    </>
  );
}
