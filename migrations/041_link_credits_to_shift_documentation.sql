-- Ties each progress credit to the PCR or isolated skill that earned it, so editing one updates the totals.
-- After running this, run `npx tsx scripts/credit-shift-documentation.ts` once to credit what is already documented.
ALTER TABLE student_completions ADD COLUMN IF NOT EXISTS patient_care_report_id VARCHAR REFERENCES patient_care_reports(id);
ALTER TABLE student_completions ADD COLUMN IF NOT EXISTS isolated_skills_report_id VARCHAR REFERENCES isolated_skills_reports(id);

-- Gauge, location, dose and so on for an isolated skill
ALTER TABLE isolated_skills_reports ADD COLUMN IF NOT EXISTS skill_details JSONB;
