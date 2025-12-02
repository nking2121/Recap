-- Migration 008: Clean shift date data and ensure proper text type
-- This fixes timezone issues where shifts appear on the wrong day

-- First, ensure the column is text type (in case it was changed back to timestamp)
ALTER TABLE shifts ALTER COLUMN date TYPE text;

-- Update existing timestamp data to just the date part (YYYY-MM-DD)
-- This handles both timestamp and text fields that contain full timestamp strings
UPDATE shifts 
SET date = SUBSTRING(date, 1, 10)
WHERE date LIKE '____-__-__T%';

-- Also handle any dates that might have timezone info
UPDATE shifts 
SET date = SUBSTRING(date, 1, 10)
WHERE date LIKE '____-__-__ %';

-- Add a comment to document the change
COMMENT ON COLUMN shifts.date IS 'Date of the shift in YYYY-MM-DD format (no time component to avoid timezone issues)';
