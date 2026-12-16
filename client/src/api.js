// All fetch calls live here. Online: VITE_API_URL is the Vercel API. Locally: your laptop's Express.
const BASE = import.meta.env.VITE_API_URL || "http://localhost:3000";
const API = BASE + "/api";

// Photos are stored in the database and served by the API; ?v= busts the cache after a retake.
export const attendancePhoto = (id, v = "") => `${API}/attendance/${id}/photo?v=${encodeURIComponent(v)}`;
export const studentPhoto = (id, v = "") => `${API}/students/${encodeURIComponent(id)}/photo?v=${encodeURIComponent(v)}`;

async function call(path, options = {}) {
  let res;
  try {
    res = await fetch(API + path, { ...options, headers: { "Content-Type": "application/json" } });
  } catch {
    throw { error: "Cannot reach the server. Please try again." };
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}
const send = (method, path, body) => call(path, { method, body: body ? JSON.stringify(body) : undefined });
const qs = params => (params && Object.keys(params).length ? "?" + new URLSearchParams(params) : "");

export const api = {
  // attendance_log (major table)
  attendance: params => call("/attendance" + qs(params)),
  record: id => call(`/attendance/${id}`),
  createRecord: body => send("POST", "/attendance", body),
  updateRecord: (id, body) => send("PUT", `/attendance/${id}`, body),
  deleteRecord: id => send("DELETE", `/attendance/${id}`),
  // lookups
  students: () => call("/students"),
  lookupStudent: barcode => call("/students/lookup" + qs({ barcode })),
  schedules: () => call("/schedules"),
  instructors: () => call("/instructors"),
  rooms: () => call("/rooms"),
  // other pages
  dashboard: () => call("/dashboard"),
  report: (id, date) => call(`/schedules/${encodeURIComponent(id)}/report` + qs({ date })),
  // administration
  addStudent: body => send("POST", "/students", body),
  updateStudent: (id, body) => send("PUT", `/students/${encodeURIComponent(id)}`, body),
  deleteStudent: id => send("DELETE", `/students/${encodeURIComponent(id)}`),
  addSchedule: body => send("POST", "/schedules", body),
};
