-- Rebuild lab_isolated_skills from scratch to match OEMS Required Lab Skills form
DELETE FROM paramedic_requirements WHERE category = 'lab_isolated_skills';

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
VALUES
  ('lab_isolated_skills', 'iv_access',                   4, false, true, 'Establishing Intravenous Access'),
  ('lab_isolated_skills', 'iv_infusion_medication',       2, false, true, 'Administering IV Infusion Medication'),
  ('lab_isolated_skills', 'iv_bolus_medication',          2, false, true, 'Administering IV Bolus Medication'),
  ('lab_isolated_skills', 'im_injection',                 3, false, true, 'Administering IM Injection'),
  ('lab_isolated_skills', 'io_access',                   4, false, true, 'Establishing Intraosseous Access'),
  ('lab_isolated_skills', 'ppv_with_bvm',                2, false, true, 'Performing PPV with BVM'),
  ('lab_isolated_skills', 'endotracheal_suctioning',      3, false, true, 'Performing Oral Endotracheal Suctioning'),
  ('lab_isolated_skills', 'fbao_removal_magill_forceps',  2, false, true, 'Performing FBAO Removal Using Magill Forceps'),
  ('lab_isolated_skills', 'cricothyrotomy',               2, false, true, 'Performing Cricothyrotomy'),
  ('lab_isolated_skills', 'supraglottic_airway',          3, false, true, 'Inserting Supraglottic Airway'),
  ('lab_isolated_skills', 'needle_decompression',         2, false, true, 'Performing Needle Decompression of the Chest'),
  ('lab_isolated_skills', 'synchronized_cardioversion',   2, false, true, 'Performing Synchronized Cardioversion'),
  ('lab_isolated_skills', 'defibrillation',               2, false, true, 'Performing Defibrillation'),
  ('lab_isolated_skills', 'transcutaneous_pacing',        2, false, true, 'Performing Transcutaneous Pacing'),
  ('lab_isolated_skills', 'chest_compressions',           2, false, true, 'Performing Chest Compressions'),
  ('lab_isolated_skills', 'etco2',                       2, false, true, 'End-tidal CO2 Waveform Capnography'),
  ('lab_isolated_skills', 'iv_fluid_admin_set',           2, false, true, 'Setting up an IV Fluid Administration Set and Drip Rate'),
  ('lab_isolated_skills', 'assembling_preloads',          2, false, true, 'Assembling Preloads'),
  ('lab_isolated_skills', 'draw_from_ampule_vial',        2, false, true, 'Draw from an Ampule or Vial'),
  ('lab_isolated_skills', 'intranasal_medication',        2, false, true, 'Administering Intranasal Medication'),
  ('lab_isolated_skills', 'sq_injection',                 2, false, true, 'Administering SQ Injections');

-- Fix field/clinical skills (skills category)
UPDATE paramedic_requirements SET required_total = 30 WHERE category = 'skills' AND subcategory = 'iv_access';
UPDATE paramedic_requirements SET required_total = 25 WHERE category = 'skills' AND subcategory = 'gemsis_elite_pcrs_capstones';
-- Mark non-state-specified items as NSS with 0
UPDATE paramedic_requirements SET required_total = 0, is_nss = true
  WHERE category = 'skills'
  AND subcategory IN ('intranasal_medication','intraosseous_medication','other_med_admin',
                      'venous_blood_sampling','iv_fluid_admin_set','assembling_preloads',
                      'draw_from_ampule_vial','sq_injection');
