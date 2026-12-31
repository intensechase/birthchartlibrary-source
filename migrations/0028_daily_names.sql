-- Three more daily tallies (owner 12/30/2026), each a day, a name, and how many times: 'chart' (which chart page, by
-- slug), 'miss' (a search that found nobody), 'from' (the site a visit came from). Nothing about who. Written by
-- lib/daily-names.ts, which also deletes rows after 90 days. The app login gets its access from bcl_migrate's
-- default privileges, like daily_counts (0019). Undo: DROP TABLE daily_names;
CREATE TABLE IF NOT EXISTS daily_names (
  day  DATE    NOT NULL,
  kind TEXT    NOT NULL,
  name TEXT    NOT NULL,
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind, name)
);
