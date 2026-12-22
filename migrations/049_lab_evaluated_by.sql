-- The instructor who watched a lab skill or simulation. Students name them when they enter their own assessment;
-- instructor_id stays the instructor who entered or reviewed it.
ALTER TABLE student_lab_completions ADD COLUMN IF NOT EXISTS evaluated_by VARCHAR REFERENCES users(id);
UPDATE student_lab_completions SET evaluated_by = instructor_id WHERE evaluated_by IS NULL AND review_status = 'approved' AND instructor_id IS NOT NULL;
