-- Migration: Create cohort requirements table and update cohorts table
-- Date: 2025-01-17
-- Description: Adds support for individual cohort requirement customization

-- Add use_custom_requirements field to cohorts table
ALTER TABLE cohorts 
ADD COLUMN IF NOT EXISTS use_custom_requirements BOOLEAN NOT NULL DEFAULT FALSE;

-- Create cohort_requirements table
CREATE TABLE IF NOT EXISTS cohort_requirements (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id VARCHAR NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  required_total INTEGER NOT NULL DEFAULT 0,
  is_override BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_by VARCHAR,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add foreign key constraints
ALTER TABLE cohort_requirements 
ADD CONSTRAINT fk_cohort_requirements_cohort 
FOREIGN KEY (cohort_id) REFERENCES cohorts(id) ON DELETE CASCADE;

ALTER TABLE cohort_requirements 
ADD CONSTRAINT fk_cohort_requirements_created_by 
FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cohort_requirements_cohort_id ON cohort_requirements(cohort_id);
CREATE INDEX IF NOT EXISTS idx_cohort_requirements_category ON cohort_requirements(category);
CREATE INDEX IF NOT EXISTS idx_cohort_requirements_subcategory ON cohort_requirements(subcategory);
CREATE INDEX IF NOT EXISTS idx_cohort_requirements_is_override ON cohort_requirements(is_override);

-- Create unique constraint to prevent duplicate requirements per cohort
CREATE UNIQUE INDEX IF NOT EXISTS idx_cohort_requirements_unique 
ON cohort_requirements(cohort_id, category, subcategory);

-- Add comments for documentation
COMMENT ON TABLE cohort_requirements IS 'Individual cohort requirement specifications that can override global requirements';
COMMENT ON COLUMN cohort_requirements.is_override IS 'Indicates if this requirement overrides the global default for this certification level';
COMMENT ON COLUMN cohort_requirements.notes IS 'Optional explanation for why this requirement differs from global defaults';
COMMENT ON COLUMN cohorts.use_custom_requirements IS 'Flag indicating if this cohort uses custom requirements instead of global defaults';
