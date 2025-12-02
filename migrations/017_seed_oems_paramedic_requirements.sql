-- Migration 017: Seed OEMS Paramedic Requirements
-- This migration populates the paramedic_requirements table with the exact OEMS structure
-- from the official Paramedic File Review document

-- Clear existing paramedic requirements to start fresh with OEMS structure
DELETE FROM paramedic_requirements;

-- CLINICAL/FIELD HOURS (NON CAPSTONE)
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes) VALUES
('clinical_field_hours', 'clinical_other', 0, TRUE, FALSE, 'Not State Specified'),
('clinical_field_hours', 'field_med_first_responder', 0, TRUE, FALSE, 'Not State Specified - Up to 96 hours may be performed on a MFR'),
('clinical_field_hours', 'field_ambulance', 0, TRUE, FALSE, 'Not State Specified'),
('clinical_field_hours', 'capstone_field_internship', 48, FALSE, FALSE, 'Required capstone field internship hours'),
('clinical_field_hours', 'total_clinical_field_hours', 348, FALSE, FALSE, 'Total required clinical and field hours');

-- CLINICAL FIELD INTERNSHIP (CAPSTONE)
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes) VALUES
('capstone', 'als_team_leads_capstone', 20, FALSE, FALSE, 'ALS Team Leads during Capstone - Does not include refusals');

-- PATIENT ASSESSMENT BY AGE
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes) VALUES
('patient_assessment_age', 'neonate_0_30_days', 2, FALSE, FALSE, 'Pediatric assessment - Neonate (0-30 days)'),
('patient_assessment_age', 'infant_1month_1year', 2, FALSE, FALSE, 'Pediatric assessment - Infant (1 month-1 year)'),
('patient_assessment_age', 'toddler_1_2_years', 2, FALSE, FALSE, 'Pediatric assessment - Toddler (1 to 2 years)'),
('patient_assessment_age', 'preschool_3_5_years', 2, FALSE, FALSE, 'Pediatric assessment - Preschool (3 to 5 years)'),
('patient_assessment_age', 'school_aged_6_12_years', 2, FALSE, FALSE, 'Pediatric assessment - School-Aged (6 to 12 years)'),
('patient_assessment_age', 'adolescent_13_18_years', 2, FALSE, FALSE, 'Pediatric assessment - Adolescent (13 to 18 years)'),
('patient_assessment_age', 'adult_19_64_years', 60, FALSE, FALSE, 'Adult assessment (19-64 years)'),
('patient_assessment_age', 'geriatric_65_plus', 18, FALSE, FALSE, 'Geriatric assessment (65+ years)');

-- PATIENT ASSESSMENT BY PATHOLOGY
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes) VALUES
('patient_assessment_pathology', 'cardiac_arrest', 0, TRUE, FALSE, 'Not State Specified'),
('patient_assessment_pathology', 'cardiac_dysrhythmias', 6, FALSE, FALSE, 'Cardiac dysrhythmias assessment'),
('patient_assessment_pathology', 'cardiac_patho_complaint', 6, FALSE, FALSE, 'Cardiac pathology/complaint assessment'),
('patient_assessment_pathology', 'distressed_neonate', 0, TRUE, FALSE, 'Not State Specified'),
('patient_assessment_pathology', 'medical_neuro_patho_complaint', 6, FALSE, FALSE, 'Medical neuro pathology/complaint assessment'),
('patient_assessment_pathology', 'ob_delivery_normal_abnormal', 0, TRUE, FALSE, 'Not State Specified'),
('patient_assessment_pathology', 'other_medical_complaint', 6, FALSE, FALSE, 'Other medical complaint assessment'),
('patient_assessment_pathology', 'psychiatric_behavior', 6, FALSE, FALSE, 'Psychiatric/behavior assessment'),
('patient_assessment_pathology', 'respiratory_patho_complaint', 4, FALSE, FALSE, 'Respiratory pathology/complaint assessment'),
('patient_assessment_pathology', 'trauma', 9, FALSE, FALSE, 'Trauma assessment');

-- SKILLS COMPLETED
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes) VALUES
('skills', 'defibrillation', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'synchronized_cardioversion', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'transcutaneous_pacing', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'ppv_with_bvm', 5, FALSE, TRUE, 'PPV with BVM - Requires success rate tracking'),
('skills', 'chest_compressions', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'endotracheal_intubation', 5, FALSE, TRUE, 'Endotracheal Intubation - Requires success rate tracking'),
('skills', 'supraglottic_airway', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'endotracheal_suctioning', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'fbao_removal_magill_forceps', 0, TRUE, TRUE, 'FBAO removal with Magill Forceps - Not State Specified'),
('skills', 'cricothyrotomy', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'needle_decompression', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'iv_access', 25, FALSE, TRUE, 'IV Access - Must be on live patients, successful if able to push fluids and secure without infiltration'),
('skills', 'io_access', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'iv_bolus_medication', 10, FALSE, TRUE, 'IV Bolus Medication - Does not include crystalloid solutions or oxygen, must be within PMDC Scope of Practice'),
('skills', 'iv_infusion_medication', 0, TRUE, TRUE, 'Not State Specified - Requires success rate tracking'),
('skills', 'im_injection', 2, FALSE, TRUE, 'IM Injection - Requires success rate tracking'),
('skills', 'gemsis_elite_pcrs_capstones', 20, FALSE, FALSE, 'GEMSIS Elite PCRs (Capstones)');

-- Update the updated_at timestamp for all records
UPDATE paramedic_requirements SET updated_at = NOW();
