import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, studentPhoto } from "../api.js";
import { Photo, PhotoCapture } from "../components.jsx";
import { fmtTime, useLoad } from "../hooks.js";

// Kiosk page: scan barcode → verify student → webcam photo → POST /api/attendance (status chosen by the API)
export default function Checkin() {
  const schedules = useLoad(() => api.schedules(), []);
  const [scheduleId, setScheduleId] = useState(""), [barcode, setBarcode] = useState("");
  const [student, setStudent] = useState(null), [photo, setPhoto] = useState("");
  const [msg, setMsg] = useState({ text: "", error: false }), [busy, setBusy] = useState(false);
  const input = useRef(null);
  const say = (text, error = false) => setMsg({ text, error });
  const sid = scheduleId || schedules.data?.[0]?.schedule_id || "";
  useEffect(() => { input.current?.focus(); }, []);

  async function verify() {
    const code = barcode.trim();
    if (!code) return say("Scan or enter a barcode first.", true);
    try { setStudent(await api.lookupStudent(code)); say("Student record found. Confirm the photo and information before check-in."); }
    catch (x) { setStudent(null); say(x.error || "Unable to verify student. Check the server.", true); }
  }

  async function checkin() {
    if (!student) return say("Verify the student's barcode first.", true);
    if (!sid) return say("Choose a class schedule.", true);
    if (!photo) return say("Capture a photo before checking in.", true);
    setBusy(true);
    try {
      const r = await api.createRecord({ student_id: student.student_id, schedule_id: sid, photo_data: photo });
      say(`Attendance saved — ${r.student_name} (${r.attendance_status})`);
      setStudent({ ...student, has_photo: true, v: Date.now() });
      setBarcode(""); setPhoto(""); input.current?.focus();
    } catch (x) { say(x.errors ? x.errors.join(" ") : x.error || "Unable to save attendance. Check the server.", true); }
    setBusy(false);
  }

  return (
    <>
      <header>
        <div><p className="eyebrow">STUDENT PORTAL</p><h1>Student Check-in</h1><p className="muted">Scan your university ID barcode to record attendance.</p></div>
        <span className="live">● SYSTEM ONLINE</span>
      </header>
      <div className="checkgrid">
        <section className="panel checkpanel">
          <h2>Scan student ID</h2>
          <label htmlFor="schedule">Class schedule</label>
          <select id="schedule" value={sid} onChange={e => setScheduleId(e.target.value)}>
            {(schedules.data || []).map(s => <option key={s.schedule_id} value={s.schedule_id}>{s.subject_code} · {s.schedule_id} · {fmtTime(s.time_start)}</option>)}
          </select>
          {schedules.error && <div className="errbox" role="alert">Could not load schedules. Check the database connection.</div>}
          <label htmlFor="barcode">Barcode number</label>
          <input id="barcode" ref={input} value={barcode} autoComplete="off" placeholder="Scan or enter barcode"
            onChange={e => setBarcode(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); verify(); } }} />
          <div className="actions"><button className="button" type="button" onClick={verify}>Verify student information</button></div>
          {student && (
            <div className="info" style={{ marginTop: 14 }}>
              <Photo className="captured" src={student.has_photo ? studentPhoto(student.student_id, student.v) : ""} alt="Registered student photo" />
              <b>{student.student_name}</b>
              <p>Student ID: {student.student_id} · Section: {student.section || "Not set"}</p>
            </div>
          )}
          <p className="muted small">Use a barcode scanner or type the barcode manually.</p>
          <PhotoCapture value={photo} onChange={setPhoto} onError={t => say(t, true)} />
          <div className="actions"><button className="button primary" type="button" onClick={checkin} disabled={busy}>{busy ? "Saving…" : "Verify & Check in"}</button></div>
          <div className={"message" + (msg.error ? " error" : "")} aria-live="polite">{msg.text}</div>
        </section>
        <section className="panel">
          <h2>Check-in instructions</h2>
          <ol className="steps">
            <li>Select your active class schedule.</li>
            <li>Scan the barcode on your university ID.</li>
            <li>Allow camera access and capture your photo.</li>
            <li>Press Verify &amp; Check in to save attendance.</li>
          </ol>
          <div className="info"><b>Attendance policy</b>
            <p>Present: within 15 minutes after the scheduled start time.</p>
            <p>Late: more than 15 minutes after the scheduled start time.</p>
            <p>One check-in per student, per class, per day.</p>
          </div>
          <Link className="textlink" to="/">← Back to dashboard</Link>
        </section>
      </div>
    </>
  );
}
