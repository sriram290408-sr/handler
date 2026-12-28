-- Run once on an existing database (create_all never alters existing tables).
-- It stops without changing anything if duplicate rows or the constraint names already exist.
BEGIN;
ALTER TABLE attendance ADD CONSTRAINT uq_attendance_day UNIQUE (student_id, date);
ALTER TABLE teacher_attendance ADD CONSTRAINT uq_teacher_attendance_day UNIQUE (teacher_id, date);
COMMIT;
