-- Site texts: reader-facing writing that is not a chart reading (love articles first, then synastry,
-- Chinese zodiac, course intros...). Moved out of the code so the public AGPL source holds no article text
-- (plan docs/site/2026-12-11-agpl-plan.md, owner OK 2026-12-11). One row per piece: kind + key + JSON body
-- (the same shape the code copy had). Edit history kept like interpretation_history.
-- Undo: DROP TABLE site_text_history; DROP TABLE site_texts; DROP FUNCTION site_texts_keep_history();
CREATE TABLE IF NOT EXISTS site_texts (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  kind       TEXT        NOT NULL,           -- 'love', ...
  key        TEXT        NOT NULL,           -- slug or lookup key within the kind
  body       JSONB       NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (kind, key)
);

CREATE TABLE IF NOT EXISTS site_text_history (
  id           BIGSERIAL   PRIMARY KEY,
  site_text_id UUID        NOT NULL,         -- no FK: a deleted text keeps its history
  changed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  action       TEXT        NOT NULL,         -- 'update' or 'delete'
  old_row      JSONB       NOT NULL
);
CREATE INDEX IF NOT EXISTS site_text_history_row_idx ON site_text_history (site_text_id, changed_at DESC);

CREATE OR REPLACE FUNCTION site_texts_keep_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF to_jsonb(NEW) - 'updated_at' IS DISTINCT FROM to_jsonb(OLD) - 'updated_at' THEN
      INSERT INTO site_text_history (site_text_id, action, old_row) VALUES (OLD.id, 'update', to_jsonb(OLD));
      NEW.updated_at := now();
    END IF;
    RETURN NEW;
  END IF;
  INSERT INTO site_text_history (site_text_id, action, old_row) VALUES (OLD.id, 'delete', to_jsonb(OLD));
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS site_texts_history_trg ON site_texts;
CREATE TRIGGER site_texts_history_trg
  BEFORE UPDATE OR DELETE ON site_texts
  FOR EACH ROW EXECUTE FUNCTION site_texts_keep_history();
