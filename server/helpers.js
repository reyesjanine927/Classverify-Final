export class HttpError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors; }
}
export const bad = errs => new HttpError(400, "Please fix the highlighted fields", Object.values(errs));

// Wrap a route: HttpError → its status; anything else → generic 500, details only in the log (SR5)
export const h = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...(err.errors ? { errors: err.errors } : {}) });
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};

// SR6: the :id must be a positive whole number before it reaches SQL
export const checkId = id => { if (!/^[1-9]\d{0,9}$/.test(id)) throw new HttpError(404, "Record not found"); };

// Present if the scan is within 15 minutes after the class start, otherwise Late (Asia/Manila time)
export function attendanceStatus(timeStart, scanned = new Date()) {
  const t = /(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeStart).trim());
  if (!t) return "Present";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(scanned).map(x => [x.type, x.value]));
  const scanSec = +p.hour * 3600 + +p.minute * 60 + +p.second;
  const startSec = +t[1] * 3600 + +t[2] * 60 + +(t[3] || 0);
  return scanSec > startSec + 15 * 60 ? "Late" : "Present";
}
