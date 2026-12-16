-- Preceptor for each student on a shift. Empty until assigned; the shift's own preceptor applies until then.
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS assigned_preceptor_name TEXT;
ALTER TABLE scheduled_shifts ADD COLUMN IF NOT EXISTS assigned_preceptor_email TEXT;
