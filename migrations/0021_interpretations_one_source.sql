-- Phase 3 step 1 (owner OK 2026-12-08; plan: docs/site/2026-12-08-phase3-plan.md).
-- One source for every reading: the interpretations table gains the fields that today live only in
-- code (the "you" readings, the reading-page entries, trait chips, a Lilly note), plus an edit history.
-- Nothing reads the new columns or types yet: no visible change on the site.
-- The table is owned by the app login (birthchart); bcl_migrate is a member of that role, which is how
-- 0018 altered birth_charts. New objects get the app's access from bcl_migrate's default privileges.

-- 1. New fields (all optional; existing rows are untouched).
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS you_text     TEXT;        -- the "you" version, for the reader's own chart
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS hook         TEXT;        -- opening line (reading entries)
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS short        TEXT[];      -- "In short": three traits
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS watch        TEXT;        -- "Watch for": one line
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS traits_plus  TEXT[];      -- + chips (phase 4)
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS traits_minus TEXT[];      -- - chips (phase 4)
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS note         TEXT;        -- optional Lilly note (STYLE: name him sparingly)
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS pair_sign    TEXT;        -- second sign (Sun with rising: sign = Sun, pair_sign = rising)
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS field        TEXT;        -- which text of a hub entry (mythology, inLove, shadow, ...)
ALTER TABLE interpretations ADD COLUMN IF NOT EXISTS updated_at   TIMESTAMPTZ NOT NULL DEFAULT now();

-- 2. New kinds of reading. Same list as before plus seven; lib/constants.ts mirrors it.
ALTER TABLE interpretations DROP CONSTRAINT IF EXISTS interpretations_type_check;
ALTER TABLE interpretations ADD CONSTRAINT interpretations_type_check CHECK (type = ANY (ARRAY[
  'planet_sign', 'planet_house', 'aspect', 'combined', 'planet_info', 'sign_info', 'house_info', 'dignity', 'element',
  'modality', 'transit', 'transit_planet_sign', 'transit_aspect_natal', 'aspect_interpretation', 'natal_aspect',
  'house_ruler', 'dispositor', 'solar_return', 'lunar_return', 'progression', 'progressed_aspect', 'lunar_phase',
  'lunar_mansion', 'void_of_course', 'retrograde', 'retrograde_natal', 'station_direct', 'station_retrograde', 'synastry',
  'synastry_aspect', 'composite', 'composite_house', 'sign_compatibility', 'davison_chart', 'nodal_axis', 'eclipse_natal',
  'north_node_sign', 'north_node_house', 'south_node_sign', 'south_node_house', 'fixed_star', 'asteroid', 'lilith', 'vertex',
  'part_of_fortune', 'solar_arc', 'profection', 'firdaria', 'zodiacal_releasing', 'ingress', 'mundane_event', 'electional',
  'horary', 'stellium', 'grand_trine', 'grand_cross', 't_square', 'yod', 'kite', 'bucket', 'bowl', 'locomotive', 'splay',
  'decanate', 'bound', 'term', 'dwad', 'sabian_symbol',
  -- added 12/8:
  'aspect_pair',   -- planet + aspect_planet + aspect_type (e.g. MOON opposition NEPTUNE)
  'aspect_type',   -- one per aspect (aspect_type = 'trine'): summary, description
  'house_sign',    -- house + sign: the sign on a house cusp ("Capricorn on the 11th")
  'sun_rising',    -- sign (Sun) + pair_sign (rising)
  'big_three',     -- planet (SUN, MOON, ASC) + sign: the Big Three opening lines
  'angle_sign',    -- planet (ASC, MC, DSC, IC, VX, POF) + sign
  'hub'            -- sign / house / planet page prose: sign or house or planet + field
]));

-- 3. One reading per key. The old key (0015) did not include pair_sign or field, so two Sun-with-rising
--    rows with the same Sun sign would clash. ON CONFLICT DO NOTHING in the seed scripts names no index,
--    so it keeps working with the wider key.
DROP INDEX IF EXISTS interpretations_logical_key_uniq;
CREATE UNIQUE INDEX IF NOT EXISTS interpretations_logical_key_uniq
  ON interpretations (type, planet, sign, house, aspect_planet, aspect_type, pair_sign, field) NULLS NOT DISTINCT;

-- 4. Edit history: every UPDATE or DELETE keeps the old row, so nothing is lost now that text leaves git.
CREATE TABLE IF NOT EXISTS interpretation_history (
  id                BIGSERIAL   PRIMARY KEY,
  interpretation_id UUID        NOT NULL,           -- no FK: a deleted reading keeps its history
  changed_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  action            TEXT        NOT NULL,           -- 'update' or 'delete'
  old_row           JSONB       NOT NULL            -- the whole row before the change
);
CREATE INDEX IF NOT EXISTS interpretation_history_row_idx ON interpretation_history (interpretation_id, changed_at DESC);

CREATE OR REPLACE FUNCTION interpretations_keep_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- only when something other than updated_at changed
    IF to_jsonb(NEW) - 'updated_at' IS DISTINCT FROM to_jsonb(OLD) - 'updated_at' THEN
      INSERT INTO interpretation_history (interpretation_id, action, old_row) VALUES (OLD.id, 'update', to_jsonb(OLD));
      NEW.updated_at := now();
    END IF;
    RETURN NEW;
  END IF;
  INSERT INTO interpretation_history (interpretation_id, action, old_row) VALUES (OLD.id, 'delete', to_jsonb(OLD));
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS interpretations_history_trg ON interpretations;
CREATE TRIGGER interpretations_history_trg
  BEFORE UPDATE OR DELETE ON interpretations
  FOR EACH ROW EXECUTE FUNCTION interpretations_keep_history();
