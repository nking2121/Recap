-- Copy current skills rows into lab_isolated_skills
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'lab_isolated_skills', subcategory, required_total, is_nss, requires_success_rate, notes
FROM paramedic_requirements
WHERE category = 'skills'
  AND subcategory NOT IN ('gemsis_elite_pcrs_capstones', 'skills_completed')
ON CONFLICT DO NOTHING;

-- Restore field/clinical values for skills category (on-patient requirements)
UPDATE paramedic_requirements SET required_total = 25, is_nss = false WHERE category = 'skills' AND subcategory = 'iv_access';
UPDATE paramedic_requirements SET required_total = 10, is_nss = false WHERE category = 'skills' AND subcategory = 'iv_bolus_medication';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'iv_infusion_medication';
UPDATE paramedic_requirements SET required_total = 2,  is_nss = false WHERE category = 'skills' AND subcategory = 'im_injection';
UPDATE paramedic_requirements SET required_total = 5,  is_nss = false WHERE category = 'skills' AND subcategory = 'endotracheal_intubation';
UPDATE paramedic_requirements SET required_total = 5,  is_nss = false WHERE category = 'skills' AND subcategory = 'ppv_with_bvm';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'defibrillation';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'synchronized_cardioversion';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'transcutaneous_pacing';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'chest_compressions';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'supraglottic_airway';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'endotracheal_suctioning';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'fbao_removal_magill_forceps';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'cricothyrotomy';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'needle_decompression';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'io_access';
UPDATE paramedic_requirements SET required_total = 0,  is_nss = true  WHERE category = 'skills' AND subcategory = 'etco2';
UPDATE paramedic_requirements SET required_total = 20, is_nss = false WHERE category = 'skills' AND subcategory = 'gemsis_elite_pcrs_capstones';
