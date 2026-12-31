-- Browsing the library charts by what people do (owner 12/30/2026). Licensed data: the rows are never committed or offered in bulk.
-- sun_sign and moon_sign are stored so the menus never work out thousands of charts on a visit.
-- Undo: DROP TABLE library_boxes; ALTER TABLE library_charts DROP COLUMN moon_sign, DROP COLUMN sun_sign;
ALTER TABLE library_charts ADD COLUMN IF NOT EXISTS moon_sign TEXT;
ALTER TABLE library_charts ADD COLUMN IF NOT EXISTS sun_sign TEXT;
CREATE TABLE IF NOT EXISTS library_boxes (
  box    TEXT    NOT NULL,              -- a key in lib/library-boxes.ts
  adb_id BIGINT  NOT NULL REFERENCES library_charts(adb_id) ON DELETE CASCADE,
  place  INTEGER NOT NULL,              -- 1 = best known in this box
  label  TEXT    NOT NULL,              -- what they did, in our words, this box's job first
  PRIMARY KEY (box, adb_id)
);
CREATE INDEX IF NOT EXISTS library_boxes_place_idx ON library_boxes (box, place);
