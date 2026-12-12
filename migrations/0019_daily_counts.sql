-- A daily tally: the date, what happened, how many times. No people, no chart
-- details, no ids (owner 2026-11-23). Written by lib/tally.ts. The app login gets
-- its access from bcl_migrate's default privileges, like auth_events (0010).
CREATE TABLE IF NOT EXISTS daily_counts (
  day   DATE    NOT NULL,
  event TEXT    NOT NULL,
  n     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event)
);
