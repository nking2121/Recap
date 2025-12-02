-- Migration 004: Update rotations table field names
-- Change supervisor_name to rotation_contact and supervisor_email to contact_email

-- Rename the columns
ALTER TABLE rotations RENAME COLUMN supervisor_name TO rotation_contact;
ALTER TABLE rotations RENAME COLUMN supervisor_email TO contact_email;

-- Add a comment to document the change
COMMENT ON COLUMN rotations.rotation_contact IS 'Contact person name for the rotation';
COMMENT ON COLUMN rotations.contact_email IS 'Contact email for the rotation';

