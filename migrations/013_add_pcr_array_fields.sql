-- Migration: Add array fields to patient_care_reports table for frontend compatibility
-- This adds fields that the frontend expects for proper PCR display

ALTER TABLE patient_care_reports ADD COLUMN IF NOT EXISTS chief_complaint_array TEXT[];
ALTER TABLE patient_care_reports ADD COLUMN IF NOT EXISTS pathology_assessment TEXT[];
