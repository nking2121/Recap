-- Course details for the cohort, used on the State File Review form
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS course_type TEXT;
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS oems_id_number TEXT;
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS course_approval_number TEXT;
ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS course_coordinator TEXT;
