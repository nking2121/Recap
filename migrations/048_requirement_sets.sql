-- Named, shareable sets of required totals. A set belongs to one state form (e.g. "2023 Paramedic"),
-- and any cohort on that form can use it. A cohort with no set uses the program defaults.
CREATE TABLE IF NOT EXISTS requirement_sets (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  form_name TEXT NOT NULL,
  description TEXT,
  created_by VARCHAR REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requirement_set_items (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  set_id VARCHAR NOT NULL REFERENCES requirement_sets(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  required_total INTEGER NOT NULL DEFAULT 0,
  UNIQUE (set_id, category, subcategory)
);

ALTER TABLE cohorts ADD COLUMN IF NOT EXISTS requirement_set_id VARCHAR REFERENCES requirement_sets(id) ON DELETE SET NULL;

-- Each cohort's existing custom totals become a set named after the cohort, used by that cohort.
-- The old cohort_requirements rows are left in place, untouched, but are no longer read.
DO $$
DECLARE c RECORD; new_id VARCHAR;
BEGIN
  FOR c IN
    SELECT co.id, co.name,
      CASE WHEN co.course_type IN ('2024 AEMT/Paramedic Combo', '2023 Paramedic', '2023 EMT', '2023 AEMT', '2024 EMT/AEMT Combo')
        THEN co.course_type
        ELSE CASE lower(co.type)
          WHEN 'emr' THEN 'EMR' WHEN 'emt' THEN '2023 EMT' WHEN 'aemt' THEN '2023 AEMT'
          WHEN 'aemt_paramedic' THEN '2024 AEMT/Paramedic Combo' ELSE '2023 Paramedic' END
      END AS form_name
    FROM cohorts co
    WHERE co.requirement_set_id IS NULL
      AND EXISTS (SELECT 1 FROM cohort_requirements r WHERE r.cohort_id = co.id)
  LOOP
    INSERT INTO requirement_sets (name, form_name, description)
      VALUES (c.name, c.form_name, 'Created from ' || c.name || '''s custom requirements')
      RETURNING id INTO new_id;
    INSERT INTO requirement_set_items (set_id, category, subcategory, required_total)
      SELECT DISTINCT ON (r.category, r.subcategory) new_id, r.category, r.subcategory, r.required_total
      FROM cohort_requirements r WHERE r.cohort_id = c.id
      ORDER BY r.category, r.subcategory, r.updated_at DESC;
    UPDATE cohorts SET requirement_set_id = new_id WHERE id = c.id;
  END LOOP;
END $$;
