-- Update existing skills to match OEMS defaults and mark state-required as non-NSS
UPDATE paramedic_requirements SET required_total = 4, is_nss = false WHERE category = 'skills' AND subcategory = 'iv_access';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'iv_infusion_medication';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'iv_bolus_medication';
UPDATE paramedic_requirements SET required_total = 3, is_nss = false WHERE category = 'skills' AND subcategory = 'im_injection';
UPDATE paramedic_requirements SET required_total = 4, is_nss = false WHERE category = 'skills' AND subcategory = 'io_access';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'ppv_with_bvm';
UPDATE paramedic_requirements SET required_total = 3, is_nss = false WHERE category = 'skills' AND subcategory = 'endotracheal_suctioning';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'fbao_removal_magill_forceps';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'cricothyrotomy';
UPDATE paramedic_requirements SET required_total = 3, is_nss = false WHERE category = 'skills' AND subcategory = 'supraglottic_airway';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'needle_decompression';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'synchronized_cardioversion';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'defibrillation';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'transcutaneous_pacing';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'chest_compressions';
UPDATE paramedic_requirements SET required_total = 2, is_nss = false WHERE category = 'skills' AND subcategory = 'etco2';

-- Endotracheal intubation is not on the OEMS isolated skills form — mark NSS
UPDATE paramedic_requirements SET is_nss = true WHERE category = 'skills' AND subcategory = 'endotracheal_intubation';

-- Add skills missing from the OEMS form
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'skills', subcategory, required_total, false, true, notes
FROM (VALUES
  ('iv_fluid_admin_set',     2, 'Setting up an IV Fluid Administration Set and Drip Rate'),
  ('assembling_preloads',    2, 'Assembling Preloads'),
  ('draw_from_ampule_vial',  2, 'Draw from an Ampule or Vial'),
  ('intranasal_medication',  2, 'Administering Intranasal Medication'),
  ('sq_injection',           2, 'Administering SQ Injections')
) AS v(subcategory, required_total, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM paramedic_requirements
  WHERE category = 'skills' AND paramedic_requirements.subcategory = v.subcategory
);
