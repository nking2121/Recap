-- Migration 016: Update Paramedic Requirements for OEMS Structure
-- This migration updates the paramedic_requirements table to match the OEMS document structure
-- and adds a new skill_success_rates table for tracking skill success rates

-- Add new fields to paramedic_requirements table
ALTER TABLE paramedic_requirements 
ADD COLUMN is_nss BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN requires_success_rate BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN notes TEXT;

-- Create new skill_success_rates table for tracking skill success rates
CREATE TABLE skill_success_rates (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id VARCHAR NOT NULL REFERENCES paramedic_requirements(id),
  student_id VARCHAR NOT NULL REFERENCES users(id),
  total_attempts INTEGER NOT NULL DEFAULT 0,
  successful_attempts INTEGER NOT NULL DEFAULT 0,
  unsuccessful_attempts INTEGER NOT NULL DEFAULT 0,
  success_percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  last_updated TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create index for performance
CREATE INDEX idx_skill_success_rates_student ON skill_success_rates(student_id);
CREATE INDEX idx_skill_success_rates_requirement ON skill_success_rates(requirement_id);

-- Add comment explaining the new structure
COMMENT ON TABLE paramedic_requirements IS 'Updated to match OEMS Paramedic requirements structure with NSS support and success rate tracking';
COMMENT ON TABLE skill_success_rates IS 'Tracks skill success rates as required by OEMS document for applicable skills';
