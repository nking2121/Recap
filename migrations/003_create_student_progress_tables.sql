-- Migration: Create Student Progress Tracking Tables
-- This migration adds tables to track individual student progress toward EMS certification requirements

-- Create student_completions table for detailed event-based tracking
CREATE TABLE IF NOT EXISTS student_completions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cohort_id VARCHAR NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  requirement_type TEXT NOT NULL, -- "clinical", "lab", "simulation"
  category TEXT NOT NULL, -- "hours", "age", "pathology", "cardiac", "airway", "medication", "labIsolatedSkills", "labSimulations", etc.
  subcategory TEXT NOT NULL, -- specific requirement name like "emergencyDepartment", "neonate", "defibrillation"
  quantity INTEGER NOT NULL DEFAULT 0, -- how many (hours, contacts, procedures)
  completed_at TIMESTAMP NOT NULL DEFAULT NOW(),
  shift_id VARCHAR REFERENCES shifts(id) ON DELETE SET NULL, -- optional link to clinical shift
  lab_session_id VARCHAR, -- optional link to lab session (string for flexibility)
  instructor_id VARCHAR REFERENCES users(id) ON DELETE SET NULL, -- who verified completion
  notes TEXT, -- optional context about the completion
  status TEXT NOT NULL DEFAULT 'completed', -- "completed", "pending", "rejected"
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create student_progress_summary table for fast UI access
CREATE TABLE IF NOT EXISTS student_progress_summary (
  student_id VARCHAR PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  cohort_id VARCHAR NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  certification_level TEXT NOT NULL, -- "emr", "emt", "aemt", "paramedic"
  
  -- Hours tracking
  emergency_department_hours INTEGER NOT NULL DEFAULT 0,
  icu_hours INTEGER NOT NULL DEFAULT 0,
  labor_and_delivery_hours INTEGER NOT NULL DEFAULT 0,
  or_hours INTEGER NOT NULL DEFAULT 0,
  cath_lab_hours INTEGER NOT NULL DEFAULT 0,
  psych_hours INTEGER NOT NULL DEFAULT 0,
  other_clinical_hours INTEGER NOT NULL DEFAULT 0,
  medical_director_hours INTEGER NOT NULL DEFAULT 0,
  other_hours INTEGER NOT NULL DEFAULT 0,
  total_hours INTEGER NOT NULL DEFAULT 0,
  
  -- Patient assessment tracking
  neonate_contacts INTEGER NOT NULL DEFAULT 0,
  infant_contacts INTEGER NOT NULL DEFAULT 0,
  toddler_contacts INTEGER NOT NULL DEFAULT 0,
  school_aged_contacts INTEGER NOT NULL DEFAULT 0,
  adolescent_contacts INTEGER NOT NULL DEFAULT 0,
  total_pediatric_contacts INTEGER NOT NULL DEFAULT 0,
  adult_contacts INTEGER NOT NULL DEFAULT 0,
  geriatric_contacts INTEGER NOT NULL DEFAULT 0,
  total_patient_contacts INTEGER NOT NULL DEFAULT 0,
  
  -- Pathology tracking
  cardiac_arrest_contacts INTEGER NOT NULL DEFAULT 0,
  cardiac_dysrhythmia_contacts INTEGER NOT NULL DEFAULT 0,
  cardiac_patho_contacts INTEGER NOT NULL DEFAULT 0,
  distressed_neonate_contacts INTEGER NOT NULL DEFAULT 0,
  neuro_patho_contacts INTEGER NOT NULL DEFAULT 0,
  ob_delivery_contacts INTEGER NOT NULL DEFAULT 0,
  other_medical_contacts INTEGER NOT NULL DEFAULT 0,
  psychiatric_contacts INTEGER NOT NULL DEFAULT 0,
  respiratory_patho_contacts INTEGER NOT NULL DEFAULT 0,
  trauma_contacts INTEGER NOT NULL DEFAULT 0,
  
  -- Cardiac skills tracking (Paramedic only)
  chest_compressions INTEGER NOT NULL DEFAULT 0,
  defibrillation INTEGER NOT NULL DEFAULT 0,
  synchronized_cardioversion INTEGER NOT NULL DEFAULT 0,
  transcutaneous_pacing INTEGER NOT NULL DEFAULT 0,
  
  -- Airway skills tracking (Paramedic only)
  cricothyrotomy INTEGER NOT NULL DEFAULT 0,
  endotracheal_intubation INTEGER NOT NULL DEFAULT 0,
  endotracheal_suction INTEGER NOT NULL DEFAULT 0,
  supraglottic_airway INTEGER NOT NULL DEFAULT 0,
  fbao_removal_mcgill_forceps INTEGER NOT NULL DEFAULT 0,
  needle_decompression INTEGER NOT NULL DEFAULT 0,
  waveform_capnography INTEGER NOT NULL DEFAULT 0,
  ppv_with_bvm INTEGER NOT NULL DEFAULT 0,
  
  -- IV & Medication skills tracking (Paramedic only)
  iv_access INTEGER NOT NULL DEFAULT 0,
  io_access INTEGER NOT NULL DEFAULT 0,
  iv_bolus_medication INTEGER NOT NULL DEFAULT 0,
  iv_infusion_medication INTEGER NOT NULL DEFAULT 0,
  im_injection INTEGER NOT NULL DEFAULT 0,
  intranasal_medication INTEGER NOT NULL DEFAULT 0,
  intraosseous_medication INTEGER NOT NULL DEFAULT 0,
  other_medication_admin INTEGER NOT NULL DEFAULT 0,
  venous_blood_sampling_labs INTEGER NOT NULL DEFAULT 0,
  
  -- Capstone tracking
  field_internship_hours INTEGER NOT NULL DEFAULT 0,
  successfully_led_als_calls INTEGER NOT NULL DEFAULT 0,
  
  -- Lab skills tracking
  establishing_intravenous_access INTEGER NOT NULL DEFAULT 0,
  administering_iv_infusion_medication INTEGER NOT NULL DEFAULT 0,
  administering_iv_bolus_medication INTEGER NOT NULL DEFAULT 0,
  administering_im_injection INTEGER NOT NULL DEFAULT 0,
  establishing_intraosseous_access INTEGER NOT NULL DEFAULT 0,
  performing_ppv_with_bvm INTEGER NOT NULL DEFAULT 0,
  performing_oral_endotracheal_suctioning INTEGER NOT NULL DEFAULT 0,
  performing_fbao_removal_magill_forceps INTEGER NOT NULL DEFAULT 0,
  performing_cricothyrotomy INTEGER NOT NULL DEFAULT 0,
  inserting_supraglottic_airway INTEGER NOT NULL DEFAULT 0,
  performing_needle_decompression_chest INTEGER NOT NULL DEFAULT 0,
  performing_synchronized_cardioversion INTEGER NOT NULL DEFAULT 0,
  performing_defibrillation INTEGER NOT NULL DEFAULT 0,
  performing_transcutaneous_pacing INTEGER NOT NULL DEFAULT 0,
  performing_chest_compressions INTEGER NOT NULL DEFAULT 0,
  end_tidal_co2_waveform_capnography INTEGER NOT NULL DEFAULT 0,
  setting_up_iv_fluid_administration_set INTEGER NOT NULL DEFAULT 0,
  assembling_preloads INTEGER NOT NULL DEFAULT 0,
  draw_from_ampule_or_vial INTEGER NOT NULL DEFAULT 0,
  administering_intranasal_medication INTEGER NOT NULL DEFAULT 0,
  administering_sq_injections INTEGER NOT NULL DEFAULT 0,
  
  -- Lab simulations tracking
  trauma_simulation_peds INTEGER NOT NULL DEFAULT 0,
  trauma_simulation_adult INTEGER NOT NULL DEFAULT 0,
  psychiatric_simulation INTEGER NOT NULL DEFAULT 0,
  complicated_ob_delivery_prolapsed_cord INTEGER NOT NULL DEFAULT 0,
  complicated_ob_delivery_breech_delivery INTEGER NOT NULL DEFAULT 0,
  distressed_neonate_simulation INTEGER NOT NULL DEFAULT 0,
  cardiac_complaint_simulation INTEGER NOT NULL DEFAULT 0,
  cardiac_arrest_simulation INTEGER NOT NULL DEFAULT 0,
  stroke_simulation_geriatric INTEGER NOT NULL DEFAULT 0,
  respiratory_simulation_peds INTEGER NOT NULL DEFAULT 0,
  respiratory_simulation_geriatric INTEGER NOT NULL DEFAULT 0,
  sepsis_simulation_geriatric INTEGER NOT NULL DEFAULT 0,
  behavioral_simulation INTEGER NOT NULL DEFAULT 0,
  uncomplicated_ob_delivery INTEGER NOT NULL DEFAULT 0,
  cardiac_dysrhythmia_simulation INTEGER NOT NULL DEFAULT 0,
  neurological_simulation INTEGER NOT NULL DEFAULT 0,
  respiratory_simulation INTEGER NOT NULL DEFAULT 0,
  other_medical_simulation INTEGER NOT NULL DEFAULT 0,
  
  -- Last updated timestamp
  last_updated TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_student_completions_student_id ON student_completions(student_id);
CREATE INDEX IF NOT EXISTS idx_student_completions_cohort_id ON student_completions(cohort_id);
CREATE INDEX IF NOT EXISTS idx_student_completions_category ON student_completions(category);
CREATE INDEX IF NOT EXISTS idx_student_completions_subcategory ON student_completions(subcategory);
CREATE INDEX IF NOT EXISTS idx_student_completions_requirement_type ON student_completions(requirement_type);
CREATE INDEX IF NOT EXISTS idx_student_completions_completed_at ON student_completions(completed_at);
CREATE INDEX IF NOT EXISTS idx_student_completions_shift_id ON student_completions(shift_id);
CREATE INDEX IF NOT EXISTS idx_student_completions_instructor_id ON student_completions(instructor_id);
CREATE INDEX IF NOT EXISTS idx_student_completions_status ON student_completions(status);

CREATE INDEX IF NOT EXISTS idx_student_progress_summary_cohort_id ON student_progress_summary(cohort_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_summary_certification_level ON student_progress_summary(certification_level);

-- Create unique constraint to prevent duplicate completions for the same requirement in the same shift/lab session
CREATE UNIQUE INDEX IF NOT EXISTS idx_student_completions_unique 
ON student_completions(student_id, category, subcategory, shift_id, lab_session_id) 
WHERE shift_id IS NOT NULL OR lab_session_id IS NOT NULL;

-- Add comments for documentation
COMMENT ON TABLE student_completions IS 'Tracks individual completion events for student progress toward EMS certification requirements';
COMMENT ON TABLE student_progress_summary IS 'Fast-access summary table for UI display of student progress totals';
COMMENT ON COLUMN student_completions.requirement_type IS 'Type of requirement: clinical (shift-based), lab (skill-based), or simulation';
COMMENT ON COLUMN student_completions.category IS 'Requirement category matching the certification level requirements tables';
COMMENT ON COLUMN student_completions.subcategory IS 'Specific requirement name that matches the subcategory in requirements tables';
COMMENT ON COLUMN student_completions.quantity IS 'Amount completed (hours, number of contacts, procedures, etc.)';
COMMENT ON COLUMN student_completions.status IS 'Completion status: completed, pending verification, or rejected';
COMMENT ON COLUMN student_progress_summary.certification_level IS 'EMS certification level: emr, emt, aemt, or paramedic';
