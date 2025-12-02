-- Migration: Remove unnecessary columns from patient_care_reports table
-- This removes fields that are no longer needed for EMS documentation

ALTER TABLE patient_care_reports DROP COLUMN IF EXISTS patient_name;
ALTER TABLE patient_care_reports DROP COLUMN IF EXISTS incident_location;
ALTER TABLE patient_care_reports DROP COLUMN IF EXISTS incident_date_time;
