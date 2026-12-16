import express from "express";
import cors from "cors";
import "dotenv/config";
import attendance from "./routes/attendance.js";
import lookups from "./routes/lookups.js";

const app = express();
app.use(express.json({ limit: "1mb" })); // photos are small JPEG data URLs (the browser shrinks them)
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));

app.use("/api/attendance", attendance); // major table: attendance_log (5 CRUD routes + photo)
app.use("/api", lookups);               // students, schedules, instructors, rooms, report, dashboard
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => { // bad JSON bodies and anything else Express catches
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid request body" });
  if (err.type === "entity.too.large") return res.status(400).json({ error: "The photo is too large. Capture it again." });
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

// Run a normal server on your laptop; on Vercel, export the app instead
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
}
export default app;
