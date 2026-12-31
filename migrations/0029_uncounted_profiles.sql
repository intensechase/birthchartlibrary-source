-- Accounts whose visits are left out of our daily counts (owner 12/30/2026): the owner's other accounts and family.
-- Set by hand, never in this repo, which is public: UPDATE profiles SET uncounted = true WHERE email = '...';
-- Read by lib/own-visits.ts. Undo: ALTER TABLE profiles DROP COLUMN uncounted;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS uncounted BOOLEAN NOT NULL DEFAULT false;
