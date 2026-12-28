-- Leadership (ACLS) call evaluations: on a Capstone shift, each call the student leads gets one,
-- filled out by the preceptor from a QR code or on the student's phone. Each passed ALS call counts
-- toward the team lead total on the state file review form. The table held no rows before this.
ALTER TABLE leadership_call_evaluations ALTER COLUMN preceptor_email DROP NOT NULL;
ALTER TABLE leadership_call_evaluations ADD COLUMN IF NOT EXISTS scheduled_shift_id VARCHAR REFERENCES scheduled_shifts(id) ON DELETE CASCADE;
-- 'link' (the preceptor scanned the code) or 'student_device' (filled out on the student's phone)
ALTER TABLE leadership_call_evaluations ADD COLUMN IF NOT EXISTS submitted_via TEXT;
ALTER TABLE leadership_call_evaluations ADD COLUMN IF NOT EXISTS comments TEXT;
CREATE INDEX IF NOT EXISTS leadership_call_evaluations_student_idx ON leadership_call_evaluations (student_id);

-- One link per call. The student shows it as a QR code; it is used up once the preceptor submits.
CREATE TABLE IF NOT EXISTS leadership_eval_links (
  token TEXT PRIMARY KEY,
  scheduled_shift_id VARCHAR NOT NULL REFERENCES scheduled_shifts(id) ON DELETE CASCADE,
  evaluation_id VARCHAR REFERENCES leadership_call_evaluations(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leadership_eval_links_shift_idx ON leadership_eval_links (scheduled_shift_id);
