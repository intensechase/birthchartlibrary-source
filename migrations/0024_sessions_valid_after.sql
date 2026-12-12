-- Sign out everywhere on a password change or reset (owner OK 2026-12-11).
-- Sign-ins are 7-day signed tokens (lib/auth.ts); a token issued before this time is refused by getUser,
-- which every page and API action uses. NULL = no cut-off (every account until its first password change).
-- Set by pages/api/auth/change-password.ts and reset-password.ts, which then re-sign the current device.
-- Undo: ALTER TABLE profiles DROP COLUMN sessions_valid_after;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sessions_valid_after TIMESTAMPTZ;
