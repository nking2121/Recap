-- When the student opened the admin's narrative feedback on a PCR. Null means the feedback is new to them.
ALTER TABLE patient_care_reports ADD COLUMN IF NOT EXISTS review_seen_at TIMESTAMP;
