-- Which cohort a lab session is for. The whole cohort attends, so there is no student limit,
-- and instructors are recorded in lab_session_enrollments rather than one per session.
ALTER TABLE lab_sessions ADD COLUMN IF NOT EXISTS cohort_id VARCHAR REFERENCES cohorts(id);
ALTER TABLE lab_sessions ALTER COLUMN instructor_id DROP NOT NULL;
ALTER TABLE lab_sessions ALTER COLUMN max_students DROP NOT NULL;
ALTER TABLE lab_sessions ALTER COLUMN max_students DROP DEFAULT;
