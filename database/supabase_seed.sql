-- Sample data for Supabase. Run AFTER supabase_schema.sql. Replace with your own records.

INSERT INTO instructor (instructor_id, instructor_name) VALUES
  ('INS-001', 'Prof. Maria Santos'),
  ('INS-002', 'Prof. Ramon Dela Cruz');

INSERT INTO room (room_no, building_name) VALUES
  ('RM-101', 'IT Building'),
  ('RM-102', 'IT Building'),
  ('LAB-201', 'Computer Laboratory Building');

INSERT INTO student (student_id, barcode, student_name, section) VALUES
  ('2023-0001', 'BARCODE-987654321', 'Jimrex Bengoa. Lorenzana', 'BSIT 3A'),
  ('2023-0002', 'PSU-BC-20230002', 'Angelica Reyes', 'BSIT 3A'),
  ('2023-0003', 'PSU-BC-20230003', 'Mark Anthony Villanueva', 'BSIT 3A'),
  ('2023-0004', 'PSU-BC-20230004', 'Katrina Mae Dizon', 'BSIT 3A'),
  ('2023-0005', 'PSU-BC-20230005', 'John Paul Ramos', 'BSIT 3A'),
  ('2023-0006', 'PSU-BC-20230006', 'Sheena Marie Bautista', 'BSIT 3B'),
  ('2023-0007', 'PSU-BC-20230007', 'Carlo Miguel Navarro', 'BSIT 3B'),
  ('2023-0008', 'PSU-BC-20230008', 'Rhea Joy Mendoza', 'BSIT 3B');

INSERT INTO schedule (schedule_id, subject_code, time_start, room_no, instructor_id) VALUES
  ('SCH-1001', 'IM1', '08:00:00', 'RM-101', 'INS-001'),
  ('SCH-1002', 'ITP3', '10:00:00', 'RM-102', 'INS-002'),
  ('SCH-1003', 'WS1', '13:00:00', 'LAB-201', 'INS-001');

INSERT INTO attendance_log (student_id, schedule_id, scan_time, attendance_status, remarks) VALUES
  ('2023-0001', 'SCH-1001', '2026-12-07 08:02:00+08', 'Present', NULL),
  ('2023-0002', 'SCH-1001', '2026-12-07 08:05:00+08', 'Present', NULL),
  ('2023-0003', 'SCH-1001', '2026-12-07 08:11:00+08', 'Present', NULL),
  ('2023-0004', 'SCH-1001', '2026-12-07 08:19:00+08', 'Late', NULL),
  ('2023-0005', 'SCH-1001', '2026-12-07 08:24:00+08', 'Late', NULL),
  ('2023-0006', 'SCH-1001', '2026-12-07 08:03:00+08', 'Present', NULL),
  ('2023-0007', 'SCH-1001', '2026-12-07 08:14:00+08', 'Present', NULL),
  ('2023-0001', 'SCH-1002', '2026-12-08 09:58:00+08', 'Present', NULL),
  ('2023-0002', 'SCH-1002', '2026-12-08 10:06:00+08', 'Present', NULL),
  ('2023-0003', 'SCH-1002', '2026-12-08 10:21:00+08', 'Late', NULL),
  ('2023-0006', 'SCH-1002', '2026-12-08 10:02:00+08', 'Present', NULL),
  ('2023-0008', 'SCH-1002', '2026-12-08 10:40:00+08', 'Late', 'Traffic delay, informed the instructor'),
  ('2023-0001', 'SCH-1003', '2026-12-09 12:55:00+08', 'Present', NULL),
  ('2023-0004', 'SCH-1003', '2026-12-09 13:03:00+08', 'Present', NULL),
  ('2023-0005', 'SCH-1003', '2026-12-09 13:17:00+08', 'Late', NULL),
  ('2023-0007', 'SCH-1003', '2026-12-09 13:05:00+08', 'Present', NULL),
  ('2023-0008', 'SCH-1003', '2026-12-09 13:00:00+08', 'Present', NULL),
  ('2023-0002', 'SCH-1003', '2026-12-09 13:30:00+08', 'Absent', 'Sick, excuse letter filed'),
  ('2023-0002', 'SCH-1001', NOW() - INTERVAL '2 hours', 'Present', NULL),
  ('2023-0003', 'SCH-1001', NOW() - INTERVAL '1 hours', 'Late', 'Arrived after the 15-minute grace period');

-- Reset the ID counter after inserting (needed if you import CSVs with log_id values)
SELECT setval(pg_get_serial_sequence('attendance_log', 'log_id'), (SELECT MAX(log_id) FROM attendance_log));
