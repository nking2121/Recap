-- Migration: Create new enrollment system tables
-- Date: 2025-01-17
-- Description: Replaces the old cohort_students table with a more efficient enrollment system

-- Create current_enrollments table (one active enrollment per student)
CREATE TABLE IF NOT EXISTS current_enrollments (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id VARCHAR NOT NULL,
  cohort_id VARCHAR NOT NULL,
  enrolled_at TIMESTAMP NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'graduated', 'withdrawn', 'transferred')),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(student_id)
);

-- Create enrollment_history table (complete audit trail)
CREATE TABLE IF NOT EXISTS enrollment_history (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id VARCHAR NOT NULL,
  cohort_id VARCHAR NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('enrolled', 'graduated', 'withdrawn', 'transferred')),
  action_date TIMESTAMP NOT NULL DEFAULT NOW(),
  reason TEXT,
  created_by VARCHAR,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Add foreign key constraints
ALTER TABLE current_enrollments 
ADD CONSTRAINT fk_current_enrollments_student 
FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE current_enrollments 
ADD CONSTRAINT fk_current_enrollments_cohort 
FOREIGN KEY (cohort_id) REFERENCES cohorts(id) ON DELETE CASCADE;

ALTER TABLE enrollment_history 
ADD CONSTRAINT fk_enrollment_history_student 
FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE enrollment_history 
ADD CONSTRAINT fk_enrollment_history_cohort 
FOREIGN KEY (cohort_id) REFERENCES cohorts(id) ON DELETE CASCADE;

ALTER TABLE enrollment_history 
ADD CONSTRAINT fk_enrollment_history_created_by 
FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_current_enrollments_student_id ON current_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_current_enrollments_cohort_id ON current_enrollments(cohort_id);
CREATE INDEX IF NOT EXISTS idx_current_enrollments_status ON current_enrollments(status);

CREATE INDEX IF NOT EXISTS idx_enrollment_history_student_id ON enrollment_history(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollment_history_cohort_id ON enrollment_history(cohort_id);
CREATE INDEX IF NOT EXISTS idx_enrollment_history_action_date ON enrollment_history(action_date);

-- Add comments for documentation
COMMENT ON TABLE current_enrollments IS 'Current active enrollment for each student (one per student)';
COMMENT ON TABLE enrollment_history IS 'Complete audit trail of all enrollment changes';
COMMENT ON COLUMN current_enrollments.status IS 'Current enrollment status: active, graduated, withdrawn, transferred';
COMMENT ON COLUMN enrollment_history.action IS 'Action performed: enrolled, graduated, withdrawn, transferred';
