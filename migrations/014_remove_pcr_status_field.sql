-- Migration: Remove status field from patient_care_reports table
-- This field is unnecessary since PCRs are either submitted or they don't exist

ALTER TABLE patient_care_reports DROP COLUMN IF EXISTS status;
