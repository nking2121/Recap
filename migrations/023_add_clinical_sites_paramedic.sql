-- Migration 023: Add clinical site subcategories to paramedic requirements
-- These sites count toward "Clinical Other" on the OEMS form but are tracked separately by programs

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_sites', 'emergency_room', 0, TRUE, FALSE, 'Emergency Room — counts toward Clinical Other on OEMS form'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_sites' AND subcategory = 'emergency_room');

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_sites', 'operating_room', 0, TRUE, FALSE, 'Operating Room — counts toward Clinical Other on OEMS form'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_sites' AND subcategory = 'operating_room');

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_sites', 'psychiatric', 0, TRUE, FALSE, 'Psychiatric — counts toward Clinical Other on OEMS form'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_sites' AND subcategory = 'psychiatric');

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_sites', 'icu', 0, TRUE, FALSE, 'ICU — counts toward Clinical Other on OEMS form'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_sites' AND subcategory = 'icu');

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'clinical_sites', 'labor_and_delivery', 0, TRUE, FALSE, 'Labor & Delivery — counts toward Clinical Other on OEMS form'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'clinical_sites' AND subcategory = 'labor_and_delivery');
