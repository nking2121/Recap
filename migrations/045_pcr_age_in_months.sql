-- Whether patient_age is in years or months. Every PCR from before this was in years.
ALTER TABLE patient_care_reports ADD COLUMN IF NOT EXISTS patient_age_unit TEXT NOT NULL DEFAULT 'years';
