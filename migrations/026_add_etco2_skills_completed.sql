-- Add EtCO2 and Skills Completed to paramedic skills requirements
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'skills', 'etco2', 0, true, true, 'EtCO2 - Not State Specified'
WHERE NOT EXISTS (
  SELECT 1 FROM paramedic_requirements WHERE category = 'skills' AND subcategory = 'etco2'
);

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'skills', 'skills_completed', 0, true, false, 'Total Skills Completed - Not State Specified'
WHERE NOT EXISTS (
  SELECT 1 FROM paramedic_requirements WHERE category = 'skills' AND subcategory = 'skills_completed'
);
