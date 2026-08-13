-- Migration 022: Add is_nss column to AEMT, EMT, EMR requirement tables
-- and mark NSS fields from the 2023 GA OEMS state forms

ALTER TABLE aemt_requirements ADD COLUMN IF NOT EXISTS is_nss BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE emt_requirements  ADD COLUMN IF NOT EXISTS is_nss BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE emr_requirements  ADD COLUMN IF NOT EXISTS is_nss BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================
-- AEMT NSS fields (2023 GA OEMS AEMT SMC)
-- ============================================================
UPDATE aemt_requirements SET is_nss = TRUE WHERE (category, subcategory) IN (
  -- Hours
  ('hours', 'field ambulance'),
  ('hours', 'field mfr'),
  ('hours', 'clinical'),
  -- Pathology
  ('pathology', 'cardiac arrest'),
  ('pathology', 'distressed neonate'),
  ('pathology', 'ob delivery normal abnormal'),
  -- Cardiac skills
  ('cardiac', 'defibrillation auto or semi-auto'),
  ('cardiac', 'performing chest compressions'),
  -- Airway skills
  ('airway', 'performing ppv with bvm'),
  ('airway', 'performing endotracheal suctioning'),
  ('airway', 'inserting supraglottic airway'),
  -- Medication / IV skills (only IV access:10 and IM:1 are specified)
  ('medication', 'establishing io access'),
  ('medication', 'administering intranasal medication'),
  ('medication', 'administering intraosseous medication'),
  ('medication', 'administering iv bolus medication'),
  ('medication', 'other med administration'),
  ('medication', 'establishing intraosseous access'),
  ('medication', 'administering intranasal med'),
  ('medication', 'administering im injection lab'),
  ('medication', 'administering sq injection'),
  ('medication', 'iv bolus medication administration'),
  -- Lab Sims
  ('labSims', 'cardiac arrest'),
  ('labSims', 'distressed neonate'),
  ('labSims', 'ob delivery normal abnormal')
);

-- ============================================================
-- EMT NSS fields (2023 GA OEMS EMT SMC)
-- ============================================================
UPDATE emt_requirements SET is_nss = TRUE WHERE (category, subcategory) IN (
  -- Hours (field ambulance: 24 is specified; mfr and clinical are NSS)
  ('hours', 'field mfr'),
  ('hours', 'clinical'),
  -- Lab Sims (only first 9 are required; remainder are NSS)
  ('labSims', 'overdose poisoning adult'),
  ('labSims', 'behavioral emergency adult'),
  ('labSims', 'obstetric emergency'),
  ('labSims', 'neonatal resuscitation'),
  ('labSims', 'multi patient incident'),
  ('labSims', 'hazmat response')
);

-- ============================================================
-- EMR NSS fields (2023 GA OEMS EMR SMC)
-- ============================================================
UPDATE emr_requirements SET is_nss = TRUE WHERE (category, subcategory) IN (
  -- All hours are NSS for EMR
  ('hours', 'field ambulance'),
  ('hours', 'field mfr'),
  ('hours', 'clinical'),
  ('hours', 'total hours'),
  -- All age/assessment counts are NSS for EMR
  ('age', 'pediatric'),
  ('age', 'adult'),
  ('age', 'geriatric'),
  ('age', 'total assessments')
);
