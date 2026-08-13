-- Update isolated skills to correct OEMS defaults
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'defibrillation';
UPDATE paramedic_requirements SET required_total = 12, is_nss = false WHERE category = 'skills' AND subcategory = 'ppv_with_bvm';
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'chest_compressions';
UPDATE paramedic_requirements SET required_total = 10, is_nss = false WHERE category = 'skills' AND subcategory = 'endotracheal_intubation';
UPDATE paramedic_requirements SET required_total = 12, is_nss = false WHERE category = 'skills' AND subcategory = 'supraglottic_airway';
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'endotracheal_suctioning';
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'iv_infusion_medication';
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'im_injection';
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'intranasal_medication';
UPDATE paramedic_requirements SET required_total = 4,  is_nss = false WHERE category = 'skills' AND subcategory = 'etco2';

-- Add new skills missing from previous migration
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'skills', subcategory, required_total, false, true, notes
FROM (VALUES
  ('intraosseous_medication', 4, 'Intraosseous Medication'),
  ('other_med_admin',         4, 'Other Med. Administration (PO/SL/TD/Etc.)'),
  ('venous_blood_sampling',   4, 'Venous Blood Sampling (Labs)')
) AS v(subcategory, required_total, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM paramedic_requirements WHERE category = 'skills' AND paramedic_requirements.subcategory = v.subcategory
);

-- Replace lab_simulations with correct 18 OEMS items
DELETE FROM paramedic_requirements WHERE category = 'lab_simulations';

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
VALUES
  ('lab_simulations', 'trauma_simulation_peds',          1, false, false, 'Trauma Simulation (Peds)'),
  ('lab_simulations', 'trauma_simulation_adult',         1, false, false, 'Trauma Simulation (Adult)'),
  ('lab_simulations', 'psychiatric_simulation',          1, false, false, 'Psychiatric Simulation'),
  ('lab_simulations', 'complicated_ob_prolapsed_cord',   1, false, false, 'Complicated OB Delivery-Prolapsed Cord'),
  ('lab_simulations', 'complicated_ob_breech_delivery',  1, false, false, 'Complicated OB Delivery-Breech Delivery'),
  ('lab_simulations', 'distressed_neonate_simulation',   1, false, false, 'Distressed Neonate Simulation'),
  ('lab_simulations', 'cardiac_complaint_simulation',    1, false, false, 'Cardiac Complaint Simulation'),
  ('lab_simulations', 'cardiac_arrest_simulation',       1, false, false, 'Cardiac Arrest Simulation'),
  ('lab_simulations', 'stroke_simulation_geriatric',     1, false, false, 'Stroke Simulation (Geriatric)'),
  ('lab_simulations', 'respiratory_simulation_peds',     1, false, false, 'Respiratory Simulation (Peds)'),
  ('lab_simulations', 'respiratory_simulation_geriatric',1, false, false, 'Respiratory Simulation (Geriatric)'),
  ('lab_simulations', 'sepsis_simulation_geriatric',     1, false, false, 'Sepsis Simulation (Geriatric)'),
  ('lab_simulations', 'behavioral_simulation',           1, false, false, 'Behavioral Simulation'),
  ('lab_simulations', 'uncomplicated_ob_delivery',       1, false, false, 'Uncomplicated OB Delivery'),
  ('lab_simulations', 'cardiac_dysrhythmia_simulation',  1, false, false, 'Cardiac Dysrhythmia Simulation'),
  ('lab_simulations', 'neurological_simulation',         1, false, false, 'Neurological Simulation'),
  ('lab_simulations', 'respiratory_simulation',          1, false, false, 'Respiratory Simulation'),
  ('lab_simulations', 'other_medical_simulation',        1, false, false, 'Other Medical Simulation');

-- Add Simulation Skills (separate required minimums)
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'simulation_skills', subcategory, required_total, false, false, notes
FROM (VALUES
  ('cardiac_arrest',             4, 'Cardiac Arrest'),
  ('distressed_neonate',         4, 'Distressed Neonate'),
  ('ob_delivery_normal_abnormal',4, 'OB Delivery Normal/Abnormal')
) AS v(subcategory, required_total, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM paramedic_requirements WHERE category = 'simulation_skills' AND paramedic_requirements.subcategory = v.subcategory
);
