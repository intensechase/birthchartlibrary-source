-- Last step of the 0013 encryption rollout: drop the four plain birth columns (security check 12/31/2026).
-- Emptied 12/23, no code reads or writes them since 12/29; the encrypted _enc columns hold the data.
-- Stops, and changes nothing, if any of the four still holds a value.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM birth_charts WHERE num_nonnulls(birth_time, birth_city, birth_lat, birth_lng) > 0) THEN
    RAISE EXCEPTION '0026: a plain birth column still holds a value; nothing dropped';
  END IF;
END $$;

ALTER TABLE birth_charts
  DROP COLUMN birth_time,
  DROP COLUMN birth_city,
  DROP COLUMN birth_lat,
  DROP COLUMN birth_lng;
