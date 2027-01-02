// The twelve lessons of the course on /start, by email (owner 1/1/2027; before that, all 47 pages of the learning path). Two a week.
// A reader signs up (pages/api/course/subscribe.ts), confirms from the email
// (pages/course.tsx -> api/course/confirm.ts) and gets lesson 1 at once. The
// daily job (api/cron/course-email.ts) sends the rest: 3 days after an odd
// numbered lesson, 4 after an even one, so two a week, spread by signup day.
// Each email is a short intro (site_texts kind 'course-email', keyed by lesson number) plus a link that opens
// that lesson on /start; the email never copies the lesson.

import { randomBytes } from 'crypto'
import { query, queryOne } from './db'
import { env } from './env'
import { COURSE, stepHash } from './course-steps'
import { siteTexts } from './content/site-texts'
import { sendCourseLessonEmail } from './emails'

export const COURSE_TOTAL = COURSE.length

/** Most lessons the job sends in one run; anyone left over is still due the next day. Keeps a run under Resend's daily cap. */
export const COURSE_DAILY_CAP = 90

export interface CourseRow {
  id: string
  email: string
  token: string
  lessons_sent: number
  last_sent_at: string | null
}

export function newCourseToken(): string {
  return randomBytes(24).toString('base64url')
}

export function courseLinks(token: string) {
  const base = env.appUrl.replace(/\/$/, '')
  const t = encodeURIComponent(token)
  return {
    confirm: `${base}/course?confirm=${t}`,
    unsubPage: `${base}/course?stop=${t}`,
    unsubApi: `${base}/api/course/unsubscribe?token=${t}`,
  }
}

/** SQL for "who is due today". Day counting is by UTC date so a run at the same hour each day keeps the gaps exact. */
export const DUE_SQL = `
  SELECT id, email, token, lessons_sent, last_sent_at
  FROM course_subscribers
  WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL AND finished_at IS NULL
    AND lessons_sent < $1
    AND (last_sent_at IS NULL
         OR (last_sent_at AT TIME ZONE 'UTC')::date
            <= (now() AT TIME ZONE 'UTC')::date - (CASE WHEN lessons_sent % 2 = 1 THEN 3 ELSE 4 END))
  ORDER BY last_sent_at NULLS FIRST, confirmed_at
  LIMIT $2`

export async function dueSubscribers(limit = COURSE_DAILY_CAP): Promise<CourseRow[]> {
  return query<CourseRow>(DUE_SQL, [COURSE_TOTAL, limit])
}

/**
 * Send the next lesson to one subscriber. The row is claimed first (lessons_sent
 * must still be what we read), so a confirm click and the daily job can never send
 * the same lesson twice. A failed send puts the row back for the next run.
 */
export async function sendNextLesson(row: CourseRow): Promise<'sent' | 'failed' | 'skipped'> {
  const i = row.lessons_sent
  const lesson = COURSE[i]
  if (!lesson) return 'skipped'
  const intro = (await siteTexts<string[]>('course-email')).get(String(i + 1))
  if (!intro) {
    console.error(`course: no intro for lesson ${i + 1}`)
    return 'failed'
  }

  const claimed = await queryOne<{ id: string }>(
    `UPDATE course_subscribers
        SET lessons_sent = lessons_sent + 1, last_sent_at = now(),
            finished_at = CASE WHEN lessons_sent + 1 >= $3 THEN now() ELSE NULL END
      WHERE id = $1 AND lessons_sent = $2 AND unsubscribed_at IS NULL
      RETURNING id`,
    [row.id, i, COURSE_TOTAL],
  )
  if (!claimed) return 'skipped'

  const links = courseLinks(row.token)
  const next = COURSE[i + 1]
  const base = env.appUrl.replace(/\/$/, '')
  const ok = await sendCourseLessonEmail(row.email, {
    n: i + 1,
    total: COURSE_TOTAL,
    title: lesson.title,
    url: `${base}/start?utm_source=course&utm_medium=email&utm_campaign=read-your-chart#${stepHash(i, 0)}`,
    paras: intro,
    next: next ? { n: i + 2, title: next.title } : null,
    unsubPageUrl: links.unsubPage,
    unsubApiUrl: links.unsubApi,
  })

  if (!ok) {
    await queryOne(
      `UPDATE course_subscribers SET lessons_sent = $2, last_sent_at = $3, finished_at = NULL WHERE id = $1`,
      [row.id, i, row.last_sent_at],
    )
    return 'failed'
  }
  return 'sent'
}
