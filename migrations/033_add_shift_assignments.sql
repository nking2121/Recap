-- Unit and times the clinical site gives each student after signups close.
-- Empty until assigned; the shift's own start and end times apply until then.
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS assigned_unit TEXT;
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS assigned_start_time TEXT;
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS assigned_end_time TEXT;
