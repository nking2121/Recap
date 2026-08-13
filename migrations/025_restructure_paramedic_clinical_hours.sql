-- Migration 025: Flatten clinical sites into clinical_field_hours and add missing sites

-- Move existing clinical_sites rows into clinical_field_hours
UPDATE paramedic_requirements SET category = 'clinical_field_hours' WHERE category = 'clinical_sites';

-- Add Emergency Department
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_field_hours', 'emergency_department', 0, TRUE, FALSE, 'Emergency Department hours'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_field_hours' AND subcategory = 'emergency_department');

-- Add Cath Lab
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_field_hours', 'cath_lab', 0, TRUE, FALSE, 'Cardiac Catheterization Lab hours'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_field_hours' AND subcategory = 'cath_lab');

-- Add Pediatrics clinical site
INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_field_hours', 'pediatrics_clinical', 0, TRUE, FALSE, 'Pediatrics clinical hours'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_field_hours' AND subcategory = 'pediatrics_clinical');

-- Remove the old total_clinical_field_hours row (now computed in UI)
DELETE FROM paramedic_requirements WHERE category = 'clinical_field_hours' AND subcategory = 'total_clinical_field_hours';
