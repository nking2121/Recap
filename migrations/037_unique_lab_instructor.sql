-- An instructor can be on a lab session only once, even if they click Sign Up twice.
CREATE UNIQUE INDEX IF NOT EXISTS lab_session_enrollments_session_instructor
  ON lab_session_enrollments (lab_session_id, instructor_id);
