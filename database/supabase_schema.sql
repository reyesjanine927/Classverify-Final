-- ClassVerify on Supabase (PostgreSQL). Run this first in the SQL Editor, then supabase_seed.sql.
-- Converted from database/db_project.sql (MySQL). See README "Changes from the Database project".

CREATE TABLE instructor (
  instructor_id   VARCHAR(20)  PRIMARY KEY,
  instructor_name VARCHAR(100) NOT NULL
);

CREATE TABLE room (
  room_no       VARCHAR(20)  PRIMARY KEY,
  building_name VARCHAR(100) NOT NULL
);

CREATE TABLE student (
  student_id   VARCHAR(20)  PRIMARY KEY,
  barcode      VARCHAR(50)  NOT NULL UNIQUE,
  student_name VARCHAR(100) NOT NULL,
  section      VARCHAR(20),
  photo_data   TEXT                         -- latest verified photo (data URL), served by the API
);

CREATE TABLE schedule (
  schedule_id   VARCHAR(20) PRIMARY KEY,
  subject_code  VARCHAR(20) NOT NULL,
  time_start    TIME        NOT NULL,
  room_no       VARCHAR(20) REFERENCES room(room_no),
  instructor_id VARCHAR(20) REFERENCES instructor(instructor_id)
);

-- Major table (full CRUD)
CREATE TABLE attendance_log (
  log_id            SERIAL PRIMARY KEY,
  student_id        VARCHAR(20) NOT NULL REFERENCES student(student_id),
  schedule_id       VARCHAR(20) NOT NULL REFERENCES schedule(schedule_id),
  scan_time         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  attendance_status VARCHAR(10) NOT NULL CHECK (attendance_status IN ('Present', 'Late', 'Absent')),
  remarks           VARCHAR(255),
  photo_data        TEXT,                    -- photo proof (data URL); optional for manual entries
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One record per student, per schedule, per day (a class meets again next week)
CREATE UNIQUE INDEX one_checkin_per_day
  ON attendance_log (student_id, schedule_id, ((scan_time AT TIME ZONE 'Asia/Manila')::date));

-- Lock the tables from Supabase's public Data API; Express still has full access
ALTER TABLE instructor     ENABLE ROW LEVEL SECURITY;
ALTER TABLE room           ENABLE ROW LEVEL SECURITY;
ALTER TABLE student        ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule       ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_log ENABLE ROW LEVEL SECURITY;
