-- Street address of the clinical site, used for the Google Maps link.
ALTER TABLE rotations ADD COLUMN IF NOT EXISTS site_address TEXT;
