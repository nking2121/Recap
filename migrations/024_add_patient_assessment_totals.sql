-- Migration 024: Add Total Pediatric and Total Patients rows to paramedic patient assessment

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'patient_assessment_age', 'total_pediatric', 12, FALSE, FALSE, 'Total pediatric patient assessments (Neonate through Adolescent)'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'patient_assessment_age' AND subcategory = 'total_pediatric');

INSERT INTO paramedic_requirements (category, subcategory, required_total, is_nss, requires_success_rate, notes)
SELECT 'patient_assessment_age', 'total_patients', 90, FALSE, FALSE, 'Total patient assessments across all age groups'
WHERE NOT EXISTS (SELECT 1 FROM paramedic_requirements WHERE category = 'patient_assessment_age' AND subcategory = 'total_patients');
