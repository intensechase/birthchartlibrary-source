-- Charts without a written profile (owner 12/30/2026): people with a reliable birth time from the licensed
-- Astro-Databank file. Facts only; the chart is worked out when the page is opened. Shown at
-- /celebrity-birth-charts/<slug>, never indexed. The rows are licensed data: never commit them or offer them in bulk.
-- library_settings.open_batch is the switch: a person shows when their batch is at or below it. 0 = nobody.
-- Undo: DROP TABLE library_charts; DROP TABLE library_settings;
CREATE TABLE IF NOT EXISTS library_charts (
  adb_id      BIGINT           PRIMARY KEY,
  slug        TEXT             NOT NULL UNIQUE,
  name        TEXT             NOT NULL,
  search_name TEXT             NOT NULL,       -- the name as searchKey() in lib/library-charts.ts makes it: no accents, no punctuation
  rating      TEXT             NOT NULL,
  jd_ut       DOUBLE PRECISION NOT NULL,       -- the birth moment in UTC, as given in the file
  birth_date  TEXT             NOT NULL,       -- YYYY-MM-DD, in the calendar named next
  calendar    TEXT             NOT NULL,       -- 'g' Gregorian, 'j' Julian
  birth_time  TEXT             NOT NULL,       -- HH:MM local
  place       TEXT             NOT NULL,
  lat         DOUBLE PRECISION NOT NULL,
  lng         DOUBLE PRECISION NOT NULL,
  link        TEXT             NOT NULL,       -- the credit link the license asks for
  collector   TEXT,
  held        BOOLEAN          NOT NULL DEFAULT false, -- kept for a later batch
  position    INTEGER,                         -- order by Wikipedia readers; null = not ranked yet
  batch       INTEGER                          -- null = not in a batch yet, never shown
);
CREATE INDEX IF NOT EXISTS library_charts_batch_idx ON library_charts (batch);
CREATE TABLE IF NOT EXISTS library_settings (
  id         BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  open_batch INTEGER NOT NULL DEFAULT 0,
  daily_limit INTEGER NOT NULL DEFAULT 2000      -- chart openings a day, whole site, before these charts rest
);
INSERT INTO library_settings (id) VALUES (true) ON CONFLICT DO NOTHING;
