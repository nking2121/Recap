-- Migration 021: Seed GA OEMS Requirements for AEMT, EMT, and EMR
-- Populates aemt_requirements, emt_requirements, and emr_requirements tables
-- with Georgia OEMS state-mandated minimums from 2023 SMC forms.
-- Uses the exact category/subcategory names expected by the frontend management pages.

-- Add unique constraints (safe: skips if already exists)
DO $$ BEGIN
  ALTER TABLE aemt_requirements ADD CONSTRAINT aemt_req_cat_subcat_unique UNIQUE (category, subcategory);
EXCEPTION WHEN duplicate_table THEN NULL; WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE emt_requirements ADD CONSTRAINT emt_req_cat_subcat_unique UNIQUE (category, subcategory);
EXCEPTION WHEN duplicate_table THEN NULL; WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE emr_requirements ADD CONSTRAINT emr_req_cat_subcat_unique UNIQUE (category, subcategory);
EXCEPTION WHEN duplicate_table THEN NULL; WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- AEMT REQUIREMENTS (2023 GA OEMS AEMT SMC)
-- ============================================================
DELETE FROM aemt_requirements;

-- Hours
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('hours', 'field ambulance', 0),
('hours', 'field mfr', 0),
('hours', 'clinical', 0),
('hours', 'capstone field internship', 24),
('hours', 'total hours', 96);

-- Patient Assessment by Age
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('age', 'pediatric', 5),
('age', 'adult', 10),
('age', 'geriatric', 5),
('age', 'total assessments', 30);

-- Patient Assessment by Pathology
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('pathology', 'cardiac arrest', 0),
('pathology', 'cardiac patho complaint', 4),
('pathology', 'distressed neonate', 0),
('pathology', 'medical neuro patho complaint', 4),
('pathology', 'ob delivery normal abnormal', 0),
('pathology', 'other medical complaint', 2),
('pathology', 'psychiatric behavior', 2),
('pathology', 'respiratory patho complaint', 4),
('pathology', 'trauma', 4),
('pathology', 'gemsis elite pcrs', 20);

-- Cardiac Skills (field)
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('cardiac', 'defibrillation auto or semi-auto', 0),
('cardiac', 'performing chest compressions', 0);

-- Airway Skills (field)
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('airway', 'performing ppv with bvm', 0),
('airway', 'performing endotracheal suctioning', 0),
('airway', 'inserting supraglottic airway', 0),
('airway', 'waveform capnography', 5);

-- Medication / IV Skills (field)
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('medication', 'establishing iv access', 10),
('medication', 'establishing io access', 0),
('medication', 'administering im injection', 1),
('medication', 'administering intranasal medication', 0),
('medication', 'administering intraosseous medication', 0),
('medication', 'administering iv bolus medication', 0),
('medication', 'other med administration', 0),
('medication', 'establishing intravenous access', 10),
('medication', 'establishing intraosseous access', 0),
('medication', 'administering intranasal med', 0),
('medication', 'administering im injection lab', 0),
('medication', 'administering sq injection', 0),
('medication', 'iv bolus medication administration', 0);

-- Lab: Isolated Skills
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('labSkills', 'supraglottic airway insertion removal', 5),
('labSkills', 'tracheal suctioning', 2),
('labSkills', 'end-tidal co2 waveform capnography', 2),
('labSkills', 'setting up iv fluid administration set', 2),
('labSkills', 'establishing intravenous access lab', 4),
('labSkills', 'assembling preloads', 2),
('labSkills', 'draw from ampule or vial', 2),
('labSkills', 'administering intranasal medication lab', 2),
('labSkills', 'administering sq injection lab', 2),
('labSkills', 'iv bolus medication administration lab', 2),
('labSkills', 'venous blood sampling labs', 2),
('labSkills', 'end-tidal co2 monitoring interpretation', 2);

-- Lab: Required Simulations (9 scenarios, 1 each)
INSERT INTO aemt_requirements (category, subcategory, required_total) VALUES
('labSims', 'pediatric respiratory cardiac', 1),
('labSims', 'pediatric medical', 1),
('labSims', 'pediatric trauma', 1),
('labSims', 'adult cardiac', 1),
('labSims', 'adult medical', 1),
('labSims', 'adult trauma', 1),
('labSims', 'geriatric cardiac', 1),
('labSims', 'geriatric medical', 1),
('labSims', 'geriatric trauma', 1),
('labSims', 'cardiac arrest', 0),
('labSims', 'distressed neonate', 0),
('labSims', 'ob delivery normal abnormal', 0);

-- ============================================================
-- EMT REQUIREMENTS (2023 GA OEMS EMT SMC)
-- ============================================================
DELETE FROM emt_requirements;

-- Hours
INSERT INTO emt_requirements (category, subcategory, required_total) VALUES
('hours', 'field ambulance', 24),
('hours', 'field mfr', 0),
('hours', 'clinical', 0),
('hours', 'total hours', 48);

-- Patient Assessment by Age
INSERT INTO emt_requirements (category, subcategory, required_total) VALUES
('age', 'pediatric', 2),
('age', 'adult', 5),
('age', 'geriatric', 5),
('age', 'total assessments', 20);

-- Skills (pathology category used for field skills per frontend mapping)
INSERT INTO emt_requirements (category, subcategory, required_total) VALUES
('pathology', 'vital signs', 20),
('pathology', 'transports', 10),
('pathology', 'gemsis elite pcrs', 10);

-- Lab: Isolated Skills (all = 2 per 2023 GA OEMS EMT form)
INSERT INTO emt_requirements (category, subcategory, required_total) VALUES
('labSkills', 'lifting and transferring patient to stretcher', 2),
('labSkills', 'inserting an opa', 2),
('labSkills', 'inserting a npa', 2),
('labSkills', 'performing oral suctioning', 2),
('labSkills', 'performing fbao adult', 2),
('labSkills', 'ventilating adult patient with bvm', 2),
('labSkills', 'application of automatic transport ventilator', 2),
('labSkills', 'application of cpap', 2),
('labSkills', 'administering oxygen by nasal cannula', 2),
('labSkills', 'administering oxygen by non-rebreather', 2),
('labSkills', 'cardiac monitoring 12 lead ecg acquisition and transmission', 2),
('labSkills', 'performing comprehensive physical assessment vitals spo2 glucose', 2),
('labSkills', 'medication administration aerosol nebulized inhaled im ins l oral', 2),
('labSkills', 'performing cpr adult', 2),
('labSkills', 'mechanical cpr device', 2),
('labSkills', 'defibrillation automated or semi-automated', 2),
('labSkills', 'mechanical patient restraint', 2),
('labSkills', 'performing complicated uncomplicated delivery', 2),
('labSkills', 'ventilating pediatric patient with bvm', 2),
('labSkills', 'ventilating neonate patient with bvm', 2),
('labSkills', 'performing cpr pediatric', 2),
('labSkills', 'performing cpr neonate', 2),
('labSkills', 'performing fbao infant', 2),
('labSkills', 'pediatric restraint device for stretcher', 2),
('labSkills', 'applying cervical collar and lsb', 2),
('labSkills', 'performing spinal motion restriction', 2),
('labSkills', 'hemorrhage control and shock management', 2),
('labSkills', 'dressing and bandaging soft tissue injury', 2),
('labSkills', 'packing bleeding wound', 2),
('labSkills', 'applying occlusive dressing to open wound to thorax', 2),
('labSkills', 'stabilizing impaled object', 2),
('labSkills', 'eye irrigation', 2),
('labSkills', 'splinting suspected long bone injury', 2),
('labSkills', 'splinting suspected joint injury', 2),
('labSkills', 'application of traction splint', 2);

-- Lab: Required Simulations (9 scenarios, 1 each)
INSERT INTO emt_requirements (category, subcategory, required_total) VALUES
('labSims', 'cardiac arrest adult', 1),
('labSims', 'respiratory failure adult', 1),
('labSims', 'shock adult', 1),
('labSims', 'cardiac arrest pediatric', 1),
('labSims', 'respiratory failure pediatric', 1),
('labSims', 'shock pediatric', 1),
('labSims', 'major trauma adult', 1),
('labSims', 'major trauma pediatric', 1),
('labSims', 'stroke cva adult', 1),
('labSims', 'overdose poisoning adult', 0),
('labSims', 'behavioral emergency adult', 0),
('labSims', 'obstetric emergency', 0),
('labSims', 'neonatal resuscitation', 0),
('labSims', 'multi patient incident', 0),
('labSims', 'hazmat response', 0);

-- ============================================================
-- EMR REQUIREMENTS (2023 GA OEMS EMR SMC)
-- ============================================================
DELETE FROM emr_requirements;

-- Hours (all NSS = 0 per 2023 GA OEMS EMR form)
INSERT INTO emr_requirements (category, subcategory, required_total) VALUES
('hours', 'field ambulance', 0),
('hours', 'field mfr', 0),
('hours', 'clinical', 0),
('hours', 'total hours', 0);

-- Patient Assessment by Age (all NSS = 0)
INSERT INTO emr_requirements (category, subcategory, required_total) VALUES
('age', 'pediatric', 0),
('age', 'adult', 0),
('age', 'geriatric', 0),
('age', 'total assessments', 0);

-- Skills (pathology category)
INSERT INTO emr_requirements (category, subcategory, required_total) VALUES
('pathology', 'vital signs', 5),
('pathology', 'gemsis elite pcrs', 5);

-- Lab: Core Skills (all = 2 per 2023 GA OEMS EMR form)
INSERT INTO emr_requirements (category, subcategory, required_total) VALUES
('labSkills', 'stretcher operations manual automatic', 2),
('labSkills', 'lifting transferring patient stretcher', 2),
('labSkills', 'basic airway maneuvers', 2),
('labSkills', 'inserting opa', 2),
('labSkills', 'performing oral suctioning', 2),
('labSkills', 'ventilating adult bvm', 2),
('labSkills', 'administering oxygen nasal cannula', 2),
('labSkills', 'administering oxygen non-rebreather', 2),
('labSkills', 'assessment breathing breath sounds', 2),
('labSkills', 'assessment pulses', 2),
('labSkills', 'assessment pulse oximetry', 2),
('labSkills', 'assessment blood pressure auscultation', 2),
('labSkills', 'assessment blood glucose levels', 2),
('labSkills', 'assist administering epi pen', 2),
('labSkills', 'assist administering naloxone', 2),
('labSkills', 'performing cpr aed', 2),
('labSkills', 'performing uncomplicated childbirth', 2),
('labSkills', 'pediatric restraining system', 2),
('labSkills', 'applying cervical collar lsb', 2),
('labSkills', 'hemorrhage control shock management', 2),
('labSkills', 'dressing bandaging soft tissue', 2),
('labSkills', 'managing burns', 2),
('labSkills', 'stabilizing impaled object', 2),
('labSkills', 'splinting long bone injury', 2),
('labSkills', 'splinting joint injury', 2);

-- Lab: Required Simulations (9 scenarios, 1 each per 2023 GA OEMS EMR form)
INSERT INTO emr_requirements (category, subcategory, required_total) VALUES
('labSims', 'pediatric respiratory', 1),
('labSims', 'pediatric medical', 1),
('labSims', 'pediatric trauma', 1),
('labSims', 'adult cardiac', 1),
('labSims', 'adult medical', 1),
('labSims', 'adult trauma', 1),
('labSims', 'geriatric cardiac', 1),
('labSims', 'geriatric medical', 1),
('labSims', 'geriatric trauma', 1);
