-- Ties each lab evaluation to the lab session it was done in, and each progress credit to its
-- evaluation so removing the evaluation removes the credit.
ALTER TABLE student_lab_completions ADD COLUMN IF NOT EXISTS lab_session_id VARCHAR REFERENCES lab_sessions(id);
ALTER TABLE student_completions ADD COLUMN IF NOT EXISTS lab_evaluation_id VARCHAR REFERENCES student_lab_completions(id);
