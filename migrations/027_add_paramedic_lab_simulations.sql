-- Add Lab: Simulations category for paramedic requirements
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'lab_simulations', subcategory, required_total, is_nss, true, notes
FROM (VALUES
  ('cardiac_arrest_adult',       3, false, 'Cardiac Arrest - Adult'),
  ('respiratory_failure_adult',  3, false, 'Respiratory Failure - Adult'),
  ('shock_adult',                3, false, 'Shock - Adult'),
  ('cardiac_arrest_pediatric',   2, false, 'Cardiac Arrest - Pediatric'),
  ('respiratory_failure_pediatric', 2, false, 'Respiratory Failure - Pediatric'),
  ('shock_pediatric',            2, false, 'Shock - Pediatric'),
  ('major_trauma_adult',         3, false, 'Major Trauma - Adult'),
  ('major_trauma_pediatric',     2, false, 'Major Trauma - Pediatric'),
  ('stroke_cva_adult',           2, false, 'Stroke/CVA - Adult'),
  ('overdose_poisoning_adult',   2, false, 'Overdose/Poisoning - Adult'),
  ('behavioral_emergency_adult', 2, false, 'Behavioral Emergency - Adult'),
  ('obstetric_emergency',        2, false, 'Obstetric Emergency'),
  ('neonatal_resuscitation',     2, false, 'Neonatal Resuscitation'),
  ('multi_patient_incident',     1, false, 'Multi-Patient Incident'),
  ('hazmat_response',            1, true,  'Hazmat Response - Not State Specified')
) AS v(subcategory, required_total, is_nss, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM paramedic_requirements
  WHERE category = 'lab_simulations' AND paramedic_requirements.subcategory = v.subcategory
);
