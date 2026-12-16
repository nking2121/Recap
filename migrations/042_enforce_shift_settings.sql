-- When an admin reopened a shift whose documentation time limit had passed
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS documentation_reopened_at TIMESTAMP;

-- The signup window each signup was made through, so its limit per student can be counted
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS signup_window_id VARCHAR REFERENCES signup_windows(id) ON DELETE SET NULL;

-- These are plain days, like a shift's own date
ALTER TABLE signup_windows ALTER COLUMN shifts_available_from TYPE DATE USING shifts_available_from::date;
ALTER TABLE signup_windows ALTER COLUMN shifts_available_to TYPE DATE USING shifts_available_to::date;

-- Lab assessments a student enters have no instructor until one reviews them
ALTER TABLE student_lab_completions ALTER COLUMN instructor_id DROP NOT NULL;
ALTER TABLE student_lab_completions ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'approved';
