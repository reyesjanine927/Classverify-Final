-- db_project.sql: the ORIGINAL MySQL database (classverify_db) of the Database project.
-- NOTE: this file was rebuilt from the IM1 normalization proof and the PHP demo. Replace it with your own `mysqldump` before submitting.
CREATE DATABASE IF NOT EXISTS classverify_db CHARACTER SET utf8mb4;
USE classverify_db;

CREATE TABLE Instructor (Instructor_ID VARCHAR(20) NOT NULL PRIMARY KEY, Instructor_Name VARCHAR(100) NOT NULL);
CREATE TABLE Room (Room_No VARCHAR(20) NOT NULL PRIMARY KEY, Building_Name VARCHAR(100) NOT NULL);
CREATE TABLE Student (Student_ID VARCHAR(20) NOT NULL PRIMARY KEY, Barcode VARCHAR(50) NOT NULL UNIQUE, Student_Name VARCHAR(100) NOT NULL, Section VARCHAR(20) NULL, Photo_URL VARCHAR(255) NULL);
CREATE TABLE Schedule (Schedule_ID VARCHAR(20) NOT NULL PRIMARY KEY, Subject_Code VARCHAR(20) NOT NULL, Time_Start TIME NOT NULL, Room_No VARCHAR(20) NULL, Instructor_ID VARCHAR(20) NULL, FOREIGN KEY (Room_No) REFERENCES Room(Room_No), FOREIGN KEY (Instructor_ID) REFERENCES Instructor(Instructor_ID));
CREATE TABLE Attendance_Log (Log_ID INT AUTO_INCREMENT PRIMARY KEY, Scan_Time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, Photo_URL VARCHAR(255) NOT NULL, Attendance_Status ENUM('Present','Late','Absent') NOT NULL, Student_ID VARCHAR(20) NOT NULL, Schedule_ID VARCHAR(20) NOT NULL, FOREIGN KEY (Student_ID) REFERENCES Student(Student_ID), FOREIGN KEY (Schedule_ID) REFERENCES Schedule(Schedule_ID));

INSERT INTO Instructor VALUES ('INS-001', 'Prof. Maria Santos'), ('INS-002', 'Prof. Ramon Dela Cruz');
INSERT INTO Room VALUES ('RM-101', 'IT Building'), ('RM-102', 'IT Building'), ('LAB-201', 'Computer Laboratory Building');
INSERT INTO Student (Student_ID, Barcode, Student_Name, Section) VALUES ('2023-0001', 'BARCODE-987654321', 'Jimrex Bengoa. Lorenzana', 'BSIT 3A'), ('2023-0002', 'PSU-BC-20230002', 'Angelica Reyes', 'BSIT 3A'), ('2023-0003', 'PSU-BC-20230003', 'Mark Anthony Villanueva', 'BSIT 3A'), ('2023-0004', 'PSU-BC-20230004', 'Katrina Mae Dizon', 'BSIT 3A'), ('2023-0005', 'PSU-BC-20230005', 'John Paul Ramos', 'BSIT 3A'), ('2023-0006', 'PSU-BC-20230006', 'Sheena Marie Bautista', 'BSIT 3B'), ('2023-0007', 'PSU-BC-20230007', 'Carlo Miguel Navarro', 'BSIT 3B'), ('2023-0008', 'PSU-BC-20230008', 'Rhea Joy Mendoza', 'BSIT 3B');
INSERT INTO Schedule VALUES ('SCH-1001', 'IM1', '08:00:00', 'RM-101', 'INS-001'), ('SCH-1002', 'ITP3', '10:00:00', 'RM-102', 'INS-002'), ('SCH-1003', 'WS1', '13:00:00', 'LAB-201', 'INS-001');
INSERT INTO Attendance_Log (Student_ID, Schedule_ID, Scan_Time, Photo_URL, Attendance_Status) VALUES
  ('2023-0001', 'SCH-1001', '2026-12-07 08:02:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0002', 'SCH-1001', '2026-12-07 08:05:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0003', 'SCH-1001', '2026-12-07 08:11:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0004', 'SCH-1001', '2026-12-07 08:19:00', 'uploads/no-photo.svg', 'Late'),
  ('2023-0005', 'SCH-1001', '2026-12-07 08:24:00', 'uploads/no-photo.svg', 'Late'),
  ('2023-0006', 'SCH-1001', '2026-12-07 08:03:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0007', 'SCH-1001', '2026-12-07 08:14:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0001', 'SCH-1002', '2026-12-08 09:58:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0002', 'SCH-1002', '2026-12-08 10:06:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0003', 'SCH-1002', '2026-12-08 10:21:00', 'uploads/no-photo.svg', 'Late'),
  ('2023-0006', 'SCH-1002', '2026-12-08 10:02:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0008', 'SCH-1002', '2026-12-08 10:40:00', 'uploads/no-photo.svg', 'Late'),
  ('2023-0001', 'SCH-1003', '2026-12-09 12:55:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0004', 'SCH-1003', '2026-12-09 13:03:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0005', 'SCH-1003', '2026-12-09 13:17:00', 'uploads/no-photo.svg', 'Late'),
  ('2023-0007', 'SCH-1003', '2026-12-09 13:05:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0008', 'SCH-1003', '2026-12-09 13:00:00', 'uploads/no-photo.svg', 'Present'),
  ('2023-0002', 'SCH-1003', '2026-12-09 13:30:00', 'uploads/no-photo.svg', 'Absent'),
  ('2023-0002', 'SCH-1001', NOW() - INTERVAL 2 HOUR, 'uploads/no-photo.svg', 'Present'),
  ('2023-0003', 'SCH-1001', NOW() - INTERVAL 1 HOUR, 'uploads/no-photo.svg', 'Late');
