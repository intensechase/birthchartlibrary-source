-- Core notes C1 (owner OK 2026-12-09; docs/site/2026-12-09-core-notes.md, decision D4).
-- Retire the five *_reference tables: 441 rows of short placement notes, every row copied from
-- cafe_astrology (another site), read only by the old bulk bio writer scripts/enrich-celebrities-ai.ts
-- (archived 12/9 to C:/Projects/_archive/bcl-scripts/2026-12-09). No page, view, foreign key or
-- function uses them (checked 12/9; their only reads were the nightly backup).
-- Backup, restore-tested 12/9: C:/Projects/_private/bcl-check/backup-2026-12-09-reference-tables.sql
-- (owner's PC) + the nightly S3 database backups.
DROP TABLE IF EXISTS aspect_reference;
DROP TABLE IF EXISTS planet_house_reference;
DROP TABLE IF EXISTS planet_sign_reference;
DROP TABLE IF EXISTS special_points_reference;
DROP TABLE IF EXISTS zodiac_sign_reference;
