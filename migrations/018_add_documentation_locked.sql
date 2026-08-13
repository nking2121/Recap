-- Add documentation lock fields to scheduled_shifts
ALTER TABLE scheduled_shifts
  ADD COLUMN IF NOT EXISTS documentation_locked BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS documentation_locked_at TIMESTAMP;
