-- GEMSIS dropbox: students upload the PDF of each GEMSIS Elite report they finish in ImageTrend,
-- and each approved PDF counts as one report toward that requirement on the file review form.
-- The old per-shift upload never worked outside Replit and holds no rows, so the table is reshaped.
ALTER TABLE gemsis_reports ALTER COLUMN shift_id DROP NOT NULL;
ALTER TABLE gemsis_reports ADD COLUMN IF NOT EXISTS cohort_id VARCHAR REFERENCES cohorts(id) ON DELETE CASCADE;
-- Which requirement it counts toward: 'gemsis' (GEMSIS Elite PCRs) or 'capstone' (GEMSIS Elite PCRs (Capstones))
ALTER TABLE gemsis_reports ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'gemsis';
-- A fingerprint of the file, so the same PDF can't be counted twice
ALTER TABLE gemsis_reports ADD COLUMN IF NOT EXISTS sha256 TEXT;
ALTER TABLE gemsis_reports ALTER COLUMN status SET DEFAULT 'pending';
UPDATE gemsis_reports SET status = 'pending' WHERE status = 'uploaded';
CREATE INDEX IF NOT EXISTS gemsis_reports_student_idx ON gemsis_reports (student_id, cohort_id);
CREATE UNIQUE INDEX IF NOT EXISTS gemsis_reports_student_file_idx ON gemsis_reports (student_id, sha256);
