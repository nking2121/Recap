-- Lab evaluations are now named exactly as on the state file review forms; rename the ones already saved.
UPDATE student_lab_completions SET subcategory = v.new_name
FROM (VALUES
  ('Administering IV Infusion', 'Administering IV Infusion Medication'),
  ('Administering IV Bolus', 'Administering IV Bolus Medication'),
  ('Establishing IO Access', 'Establishing Intraosseous Access'),
  ('Performing PPV BVM', 'Performing PPV with BVM'),
  ('Performing Oral/ET Suctioning', 'Performing Oral Endotracheal Suctioning'),
  ('Performing FBAO Removal', 'Performing FBAO removal using Magill Forceps'),
  ('Performing Needle Decompression', 'Performing Needle Decompression of the Chest'),
  ('End-Tidal CO2 Waveform', 'End-tidal CO2 Waveform Capnography'),
  ('Setting Up IV Fluid Admin', 'Setting up an IV Fluid Administration Set and Drip Rate'),
  ('Draw from Ampule/Vial', 'Draw from an Ampule or Vial'),
  ('Administering Intranasal Med', 'Administering Intranasal Medication')
) AS v(old_name, new_name)
WHERE lab_session_id IS NOT NULL AND certification_level = 'paramedic' AND subcategory = v.old_name;
