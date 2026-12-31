-- The days a member opened their own birth chart (owner 12/30/2026), to count how many come back. Read only as totals
-- (lib/member-days.ts). Rows go after 90 days, and with the account. Undo: DROP TABLE member_days;
CREATE TABLE IF NOT EXISTS member_days (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  day     DATE NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS idx_member_days_day ON member_days (day);
