-- Migration 010: PCR Requirement Integration
-- This migration adds tables to map PCR submissions to EMS program requirements

-- Create table to map PCR fields to requirement categories
CREATE TABLE IF NOT EXISTS pcr_requirement_mappings (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_field_type VARCHAR NOT NULL, -- 'pathology' or 'intervention'
  pcr_field_value VARCHAR NOT NULL, -- e.g., 'cardiac-arrest', 'endotracheal-intubation'
  requirement_category VARCHAR NOT NULL, -- e.g., 'cardiac_skills', 'airway_skills'
  requirement_subcategory VARCHAR, -- specific requirement within category
  certification_levels TEXT[] DEFAULT '{"emr", "emt", "aemt", "paramedic"}', -- which levels this applies to
  points_awarded INTEGER DEFAULT 1, -- how many requirements this satisfies
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create table to track PCR-based requirement completions
CREATE TABLE IF NOT EXISTS pcr_requirement_completions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  pcr_completion_id VARCHAR NOT NULL REFERENCES pcr_completions(id),
  student_id VARCHAR NOT NULL REFERENCES users(id),
  requirement_category VARCHAR NOT NULL,
  requirement_subcategory VARCHAR,
  pcr_field_value VARCHAR NOT NULL,
  points_awarded INTEGER DEFAULT 1,
  completed_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_pcr_requirement_mappings_field_type ON pcr_requirement_mappings(pcr_field_type);
CREATE INDEX IF NOT EXISTS idx_pcr_requirement_mappings_field_value ON pcr_requirement_mappings(pcr_field_value);
CREATE INDEX IF NOT EXISTS idx_pcr_requirement_mappings_category ON pcr_requirement_mappings(requirement_category);
CREATE INDEX IF NOT EXISTS idx_pcr_requirement_completions_student ON pcr_requirement_completions(student_id);
CREATE INDEX IF NOT EXISTS idx_pcr_requirement_completions_category ON pcr_requirement_completions(requirement_category);
CREATE INDEX IF NOT EXISTS idx_pcr_requirement_completions_pcr ON pcr_requirement_completions(pcr_completion_id);

-- Insert initial PCR field mappings for Pathology Assessment
INSERT INTO pcr_requirement_mappings (pcr_field_type, pcr_field_value, requirement_category, requirement_subcategory, points_awarded) VALUES
-- Cardiac Pathology → Patient Assessment - Cardiac
('pathology', 'cardiac-arrest', 'patient_assessment', 'cardiac', 1),
('pathology', 'cardiac-dysrhythmia', 'patient_assessment', 'cardiac', 1),
('pathology', 'cardiac-patho', 'patient_assessment', 'cardiac', 1),

-- Neurological Pathology → Patient Assessment - Neurological  
('pathology', 'neuro-patho', 'patient_assessment', 'neurological', 1),

-- Respiratory Pathology → Patient Assessment - Respiratory
('pathology', 'respiratory-patho', 'patient_assessment', 'respiratory', 1),

-- Trauma Pathology → Patient Assessment - Trauma
('pathology', 'trauma', 'patient_assessment', 'trauma', 1),

-- Other Medical Pathology → Patient Assessment - Medical
('pathology', 'other-medical', 'patient_assessment', 'medical', 1),
('pathology', 'psychiatric', 'patient_assessment', 'psychiatric', 1),
('pathology', 'distressed-neonate', 'patient_assessment', 'pediatric', 1),
('pathology', 'ob-delivery', 'patient_assessment', 'obstetric', 1);

-- Insert initial PCR field mappings for Interventions
INSERT INTO pcr_requirement_mappings (pcr_field_type, pcr_field_value, requirement_category, requirement_subcategory, points_awarded) VALUES
-- Cardiac Skills Interventions
('intervention', 'chest-compressions', 'cardiac_skills', 'cpr', 1),
('intervention', 'defibrillation', 'cardiac_skills', 'defibrillation', 1),
('intervention', 'synchronized-cardioversion', 'cardiac_skills', 'cardioversion', 1),
('intervention', 'transcutaneous-pacing', 'cardiac_skills', 'pacing', 1),
('intervention', 'ekg', 'cardiac_skills', 'ekg_interpretation', 1),
('intervention', '12-lead-ekg', 'cardiac_skills', '12_lead_ekg', 1),

-- Airway Skills Interventions
('intervention', 'endotracheal-intubation', 'airway_skills', 'intubation', 1),
('intervention', 'supraglottic-airway', 'airway_skills', 'supraglottic', 1),
('intervention', 'needle-decompression', 'airway_skills', 'decompression', 1),
('intervention', 'cricothyrotomy', 'airway_skills', 'cricothyrotomy', 1),
('intervention', 'endotracheal-suction', 'airway_skills', 'suction', 1),
('intervention', 'fbao-removal-mcgill', 'airway_skills', 'fbao_removal', 1),
('intervention', 'waveform-capnography', 'airway_skills', 'capnography', 1),
('intervention', 'ppv-with-bvm', 'airway_skills', 'bvm_ventilation', 1),

-- IV/IO/Blood Draw Interventions
('intervention', 'iv-access', 'iv_medication_skills', 'iv_access', 1),
('intervention', 'io-access', 'iv_medication_skills', 'io_access', 1),
('intervention', 'venous-blood-sampling', 'iv_medication_skills', 'blood_draw', 1),

-- Medication Interventions
('intervention', 'iv-bolus-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'iv-infusion-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'im-injection', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'intranasal-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'intraosseous-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'subcutaneous-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'oral-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'rectal-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'sublingual-medication', 'iv_medication_skills', 'medication_administration', 1),
('intervention', 'transdermal-medication', 'iv_medication_skills', 'medication_administration', 1);
