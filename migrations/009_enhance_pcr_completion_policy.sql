-- Migration 009: Simplify PCR Completion Policy System
-- This migration adds basic PCR completion tracking without complex policy management

-- Add new fields to shifts table for PCR tracking
ALTER TABLE shifts ADD COLUMN IF NOT EXISTS pcr_deadline TIMESTAMP;
ALTER TABLE shifts ADD COLUMN IF NOT EXISTS pcr_status TEXT DEFAULT 'pending';

-- Create new pcr_completions table for basic tracking
CREATE TABLE IF NOT EXISTS pcr_completions (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id VARCHAR NOT NULL REFERENCES shifts(id),
  student_id VARCHAR NOT NULL REFERENCES users(id),
  deadline TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_pcr_completions_shift_id ON pcr_completions(shift_id);
CREATE INDEX IF NOT EXISTS idx_pcr_completions_student_id ON pcr_completions(student_id);
CREATE INDEX IF NOT EXISTS idx_pcr_completions_deadline ON pcr_completions(deadline);
CREATE INDEX IF NOT EXISTS idx_pcr_completions_status ON pcr_completions(status);
CREATE INDEX IF NOT EXISTS idx_shifts_pcr_deadline ON shifts(pcr_deadline);
CREATE INDEX IF NOT EXISTS idx_shifts_pcr_status ON shifts(pcr_status);
