-- Requests from EMS programs that want to use RECAP, sent from the public Program Registration page.
CREATE TABLE IF NOT EXISTS program_registrations (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_name TEXT NOT NULL,
  program_type TEXT NOT NULL,
  certification_levels TEXT[] NOT NULL,
  students_per_year INTEGER,
  contact_name TEXT NOT NULL,
  contact_title TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  features TEXT[] NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);
