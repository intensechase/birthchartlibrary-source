import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { sendNextLesson, type CourseRow } from '@/lib/course'
import { tally } from '@/lib/tally'

// Confirm from the button on /course?confirm=<token>. A POST, not the email link
// itself, so mail scanners that open links cannot confirm for someone. Lesson 1
// goes out right away; the daily job sends the rest.
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!await rateLimit(`course-confirm-ip:${getClientIp(req)}`, 20, 3600000)) {
    return res.status(429).json({ error: 'Too many tries. Please wait and try again.' })
  }

  const token = req.body?.token
  if (typeof token !== 'string' || token.length < 20 || token.length > 64) {
    return res.status(400).json({ error: 'This link is not valid.' })
  }

  const row = await queryOne<CourseRow & { first: boolean }>(
    `UPDATE course_subscribers SET confirmed_at = COALESCE(confirmed_at, now()), unsubscribed_at = NULL
      WHERE token = $1
      RETURNING id, email, token, lessons_sent, last_sent_at, (last_sent_at IS NULL) AS first`,
    [token],
  )
  if (!row) return res.status(404).json({ error: 'This link is not valid any more. Sign up again on the Start page.' })

  // Only the very first lesson is sent from here; a returning reader waits for the job.
  const sent = row.first ? await sendNextLesson(row) : 'skipped'
  if (row.first) await tally('course_confirmed')
  return res.status(200).json({ ok: true, lessonSent: sent === 'sent' })
}

export default apiHandler(handler)
