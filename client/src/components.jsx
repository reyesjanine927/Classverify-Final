import { useEffect, useRef, useState } from "react";

export const Pill = ({ value }) => <span className={"pill " + String(value).toLowerCase()}>{value}</span>;

// Loading / error / data states for a useLoad() result (FR8)
export function Load({ q, children }) {
  if (q.data === null && q.loading) return <p className="empty">Loading…</p>;
  if (q.data === null) return <div className="errbox" role="alert">{q.error} <button className="lnk" onClick={q.reload}>Retry</button></div>;
  return <>{q.error && <div className="errbox" role="alert">{q.error}</div>}{children(q.data)}</>;
}

export const Msg = ({ ok, error }) => (
  <>
    {ok && <div className="okmsg" role="status">{ok}</div>}
    {error && <div className="errbox" role="alert">{error}</div>}
  </>
);

export function Field({ name, label, error, children }) {
  return (
    <label className="f" htmlFor={name}>{label}
      {children}
      {error && <div className="fe" id={name + "-error"} role="alert">! {error}</div>}
    </label>
  );
}

// Registered / captured photo with a placeholder when none exists
const BLANK = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><rect width='160' height='160' fill='#eef1f7'/><circle cx='80' cy='60' r='26' fill='#c5ccda'/><path d='M30 150c6-38 28-56 50-56s44 18 50 56' fill='#c5ccda'/></svg>");
export const Photo = ({ src, alt, className = "thumb", ...rest }) => (
  <img className={className} src={src || BLANK} alt={alt} onError={e => { e.currentTarget.src = BLANK; }} {...rest} />
);

export function ConfirmDialog({ open, title = "Delete record", text, onYes, onNo }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onCancel={e => { e.preventDefault(); onNo(); }}>
      <h3>{title}</h3><p>{text}</p>
      <div className="actions"><button className="button" onClick={onNo}>Cancel</button><button className="button primary" onClick={onYes}>Delete</button></div>
    </dialog>
  );
}

// onSubmit(data) returns an error string to keep the dialog open, or nothing to finish
export function FormDialog({ open, title, submitLabel = "Save", onClose, onSubmit, children }) {
  const ref = useRef(null);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { const d = ref.current; if (open && !d.open) { setErr(""); d.showModal(); } if (!open && d.open) d.close(); }, [open]);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try { const msg = await onSubmit(Object.fromEntries(new FormData(e.target))); if (msg) setErr(msg); }
    catch (x) { setErr(x.errors ? x.errors.join(" ") : x.error || "Could not save."); }
    setBusy(false);
  }
  return (
    <dialog ref={ref} onCancel={e => { e.preventDefault(); onClose(); }}>
      <form onSubmit={submit} noValidate>
        <h3>{title}</h3>{open && children}
        {err && <p className="fe" role="alert">{err}</p>}
        <div className="actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary" disabled={busy}>{submitLabel}</button></div>
      </form>
    </dialog>
  );
}

// Webcam capture shared by the Add/Edit form and the kiosk. The photo is shrunk in the browser so it stays small in the database.
// value = captured data URL ("" = none). onChange(dataUrl). onError(message).
export function PhotoCapture({ value, onChange, onError, current }) {
  const video = useRef(null), canvas = useRef(null), stream = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => () => stream.current?.getTracks().forEach(t => t.stop()), []);

  async function start() {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      video.current.srcObject = stream.current; setOn(true);
    } catch { onError("Camera permission is required to capture a verification photo."); }
  }
  function capture() {
    const v = video.current, c = canvas.current;
    if (!stream.current) return onError("Start the camera first.");
    if (!v.videoWidth) return onError("Wait for the camera preview, then capture again.");
    const scale = Math.min(1, 480 / v.videoWidth);
    c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    onChange(c.toDataURL("image/jpeg", 0.7));
  }
  return (
    <div className="capture">
      <div className="camera">
        <video ref={video} autoPlay playsInline muted hidden={!on} aria-label="Camera preview" />
        {!on && <div>Camera preview will appear here</div>}
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={start} disabled={on}>Start camera</button>
        <button type="button" className="button" onClick={capture} disabled={!on}>Capture photo</button>
        {value && <button type="button" className="button" onClick={() => onChange("")}>Discard photo</button>}
      </div>
      {(value || current) && <Photo className="captured" src={value || current} alt={value ? "Captured photo" : "Current photo"} />}
      <canvas ref={canvas} hidden />
    </div>
  );
}
