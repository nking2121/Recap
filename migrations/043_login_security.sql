-- Who is signed in. Only a hash of the browser's cookie is kept, so a copy of this table can't be used to sign in.
CREATE TABLE IF NOT EXISTS login_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS login_sessions_user_id_idx ON login_sessions(user_id);

-- Turned off when an instructor is removed or loses login access
ALTER TABLE users ADD COLUMN IF NOT EXISTS login_enabled BOOLEAN NOT NULL DEFAULT TRUE;
UPDATE users SET login_enabled = FALSE
FROM instructors
WHERE users.role = 'instructor' AND users.username = instructors.username AND instructors.has_login_access = 'false';

-- Instructors sign in with their row in users; this second, readable copy of the password was never used.
-- The readable passwords in users are scrambled by the server when it starts.
UPDATE instructors SET password = NULL WHERE password IS NOT NULL;
