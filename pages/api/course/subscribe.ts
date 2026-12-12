import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { verifyTurnstile } from '@/lib/turnstile'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { apiHandler } from '@/lib/apiHandler'
import { sendCourseConfirmEmail } from '@/lib/emails'
import { COURSE_TOTAL, courseLinks, newCourseToken } from '@/lib/course'
import { tally } from '@/lib/tally'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Sign up for the learning path by email. Always answers the same way, so the
// form never tells anyone whether an address is already on the list. A confirm
// email goes out unless the address is already confirmed and active.
async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ip = getClientIp(req)
  if (!await rateLimit(`course-sub:${ip}`, 5, 3600000)) {
    return res.status(429).json({ error: 'Too many tries. Please wait an hour and try again.' })
  }

  const { email, turnstileToken } = req.body ?? {}
  if (typeof email !== 'string' || email.length > 254 || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ error: 'Please enter a valid email address.' })
  }
  if (typeof turnstileToken !== 'string' || !await verifyTurnstile(turnstileToken)) {
    return res.status(403).json({ error: 'The check did not go through. Please try again.' })
  }

  const addr = email.toLowerCase().trim()
  // New row, or a returning address: an unsubscribed one starts unconfirmed again
  // but keeps its place in the path.
  const row = await queryOne<{ token: string; confirmed: boolean; recent: boolean }>(
    `INSERT INTO course_subscribers (email, token) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE
       SET confirmed_at = CASE WHEN course_subscribers.unsubscribed_at IS NULL THEN course_subscribers.confirmed_at ELSE NULL END,
           unsubscribed_at = NULL
     RETURNING token, confirmed_at IS NOT NULL AS confirmed,
       (confirm_sent_at IS NOT NULL AND confirm_sent_at > now() - interval '10 minutes') AS recent`,
    [addr, newCourseToken()],
  )
  if (!row) throw new Error('course subscribe: no row')

  if (!row.confirmed && !row.recent && await rateLimit(`course-confirm:${addr}`, 3, 86400000)) {
    const ok = await sendCourseConfirmEmail(addr, courseLinks(row.token).confirm, COURSE_TOTAL)
    if (ok) {
      await queryOne('UPDATE course_subscribers SET confirm_sent_at = now() WHERE email = $1', [addr])
      await tally('course_signup')
    }
  }

  return res.status(200).json({ ok: true })
}

export default apiHandler(handler)
