import pg from "pg";
import "dotenv/config";

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL || "");
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: local ? false : { rejectUnauthorized: false }, // Supabase requires an encrypted connection
  max: 3,                                              // keep it small on serverless
});
