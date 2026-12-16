import { useCallback, useEffect, useState } from "react";

// Run an API call and keep { data, error, loading }. reload() runs it again.
export function useLoad(fn, deps = []) {
  const [s, setS] = useState({ data: null, error: "", loading: true });
  const reload = useCallback(() => {
    fn().then(data => setS({ data, error: "", loading: false }))
      .catch(e => setS(p => ({ data: p.data, error: e.error || "Something went wrong.", loading: false, status: e.status })));
  }, deps); // eslint-disable-line
  useEffect(reload, [reload]);
  return { ...s, reload };
}

export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

const TZ = "Asia/Manila";
export const fmt = v => (v ? new Date(v).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }) : "—");
export const fmtTime = v => {
  const m = /(\d{2}):(\d{2})/.exec(v || "");
  if (!m) return v || "—";
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
};
// "Now" in Philippine time, in the formats the date inputs use
export const nowLocal = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 16);
export const today = () => nowLocal().slice(0, 10);
