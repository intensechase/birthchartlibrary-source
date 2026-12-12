-- Phase 2 step 8 (owner OK 2026-12-11; plan docs/site/2026-12-09-phase2-plan.md, A2): drop the five 0021 columns that
-- never got a value. Checked 12/11 on the live database: 0 of 3,392 rows and 0 of 2,558 history entries ever held
-- one; no view, index or function uses them. "In short" / "Watch for" were retired 12/9 (plain voice: cards show the
-- text alone); trait chips (traits_plus/minus, "phase 4") were never built. History rows keep their old keys (jsonb).
-- Undo: re-run the five ADD COLUMN lines from 0021 (they come back empty, as they are now).
ALTER TABLE interpretations DROP COLUMN IF EXISTS short;
ALTER TABLE interpretations DROP COLUMN IF EXISTS watch;
ALTER TABLE interpretations DROP COLUMN IF EXISTS traits_plus;
ALTER TABLE interpretations DROP COLUMN IF EXISTS traits_minus;
ALTER TABLE interpretations DROP COLUMN IF EXISTS note;
