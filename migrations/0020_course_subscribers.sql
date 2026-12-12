-- The learning path by email (owner OK 2026-12-07: two lessons a week).
-- One row per address. Double opt in: nothing is sent until confirmed_at is set
-- from the link in the confirm email. lessons_sent counts lessons delivered, so
-- the next lesson is number lessons_sent + 1 in lib/learn-path.ts. The send job
-- (pages/api/cron/course-email.ts) alternates 3 and 4 day gaps, two a week.
-- The same token confirms and unsubscribes. The app login gets its access from
-- bcl_migrate's default privileges, like daily_counts (0019).
CREATE TABLE IF NOT EXISTS course_subscribers (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT        NOT NULL UNIQUE,
  token           TEXT        NOT NULL UNIQUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirm_sent_at TIMESTAMPTZ,
  confirmed_at    TIMESTAMPTZ,
  lessons_sent    SMALLINT    NOT NULL DEFAULT 0,
  last_sent_at    TIMESTAMPTZ,
  finished_at     TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS course_subscribers_due_idx
  ON course_subscribers (last_sent_at)
  WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL AND finished_at IS NULL;
