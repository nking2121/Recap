ALTER TABLE scheduled_shifts
  ADD COLUMN IF NOT EXISTS documentation_audited BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS documentation_audited_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS documentation_audited_by VARCHAR REFERENCES users(id);
