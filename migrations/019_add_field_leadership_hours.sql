-- Add field EMS hours and leadership hours to student_progress_summary
ALTER TABLE student_progress_summary
  ADD COLUMN IF NOT EXISTS field_ems_hours INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS leadership_hours INTEGER NOT NULL DEFAULT 0;
