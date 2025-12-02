-- Migration 006: Add certification_levels field to shifts table
-- This field stores an array of certification levels that the shift applies to

-- Add the certification_levels column as a text array
ALTER TABLE shifts ADD COLUMN certification_levels TEXT[] DEFAULT '{}';

-- Add a comment to document the purpose
COMMENT ON COLUMN shifts.certification_levels IS 'Array of certification levels this shift applies to (emr, emt, aemt, paramedic, all)';

-- Create an index for better query performance on array operations
CREATE INDEX idx_shifts_certification_levels ON shifts USING GIN(certification_levels);

