import { Link, NavLink, Route, Routes } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import Attendance from "./pages/Attendance.jsx";
import AttendanceDetail from "./pages/AttendanceDetail.jsx";
import AttendanceForm from "./pages/AttendanceForm.jsx";
import Checkin from "./pages/Checkin.jsx";
import Instructor from "./pages/Instructor.jsx";
import Admin from "./pages/Admin.jsx";

const NAV = [["/", "▦ Dashboard"], ["/attendance", "☰ Attendance"], ["/checkin", "▣ Student Check-in"], ["/instructor", "◷ Instructor"], ["/admin", "⚙ Administration"]];

export default function App() {
  return (
    <>
      <aside className="sidebar">
        <div className="brand"><span className="brandmark">CV</span><div><b>ClassVerify</b><small>Attendance Management</small></div></div>
        <nav>{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>{label}</NavLink>)}</nav>
        <div className="sidefoot">Partido State University<br />Institute of Information Technology</div>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/attendance/new" element={<AttendanceForm />} />
          <Route path="/attendance/:id" element={<AttendanceDetail />} />
          <Route path="/attendance/:id/edit" element={<AttendanceForm />} />
          <Route path="/checkin" element={<Checkin />} />
          <Route path="/instructor" element={<Instructor />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<p className="empty">Page not found. <Link to="/">Go to the dashboard</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
