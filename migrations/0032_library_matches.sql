-- Library charts that may be offered as a celebrity match (owner 12/30/2026). Licensed data: the rows are never committed or offered in bulk.
-- Being in this table is the permission: killers, war criminals, and the like are simply not in it. The rising sign is stored because it needs the
-- birthplace as well as the moment, which is too slow to work out for hundreds of people on a visit.
-- Undo: DROP TABLE library_matches;
CREATE TABLE IF NOT EXISTS library_matches (
  adb_id      BIGINT  PRIMARY KEY REFERENCES library_charts(adb_id) ON DELETE CASCADE,
  rising_sign TEXT    NOT NULL,
  place       INTEGER NOT NULL,         -- 1 = best known of everyone here
  label       TEXT    NOT NULL          -- what they did, in our words, main job first
);
