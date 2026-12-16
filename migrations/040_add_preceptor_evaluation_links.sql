-- The link behind each student's evaluation QR code. One per student per shift; it never expires,
-- so an admin can email the same link later when an evaluation was missed.
CREATE TABLE IF NOT EXISTS preceptor_evaluation_links (
  token TEXT PRIMARY KEY,
  scheduled_shift_id VARCHAR NOT NULL UNIQUE REFERENCES scheduled_shifts(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

-- Students cannot see an evaluation until an admin has reviewed it.
ALTER TABLE preceptor_evaluations ADD COLUMN IF NOT EXISTS submitted_via TEXT;
ALTER TABLE preceptor_evaluations ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP;
ALTER TABLE preceptor_evaluations ADD COLUMN IF NOT EXISTS reviewed_by VARCHAR REFERENCES users(id);
