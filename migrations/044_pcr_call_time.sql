-- When the call came in, or on a hospital shift when the student first saw the patient (HH:MM). PCRs from before this have none.
ALTER TABLE patient_care_reports ADD COLUMN IF NOT EXISTS call_time TEXT;
