-- Migration 005: Add rotationId field to shifts table
-- This field links clinical and field shifts to their associated rotations

-- Add the rotation_id column with a foreign key reference
ALTER TABLE shifts ADD COLUMN rotation_id VARCHAR REFERENCES rotations(id);

-- Add a comment to document the purpose
COMMENT ON COLUMN shifts.rotation_id IS 'Foreign key reference to rotations table for clinical and field shifts';

-- Create an index for better query performance
CREATE INDEX idx_shifts_rotation_id ON shifts(rotation_id);

