import type { NextApiRequest, NextApiResponse } from 'next'
import { timingSafeEqual } from 'crypto'
import * as Sentry from '@sentry/nextjs'
import { queryOne } from '@/lib/db'
import { env } from '@/lib/env'
import { apiHandler } from '@/lib/apiHandler'
import { forgetOldNames } from '@/lib/daily-names'
import { forgetOldMemberDays } from '@/lib/member-days'
import { sendWeeklyReport } from '@/lib/weekly-report'
import { dueSubscribers, sendNextLesson, COURSE_DAILY_CAP } from '@/lib/course'

// Daily at 15:00 UTC (deploy/cron/birthchartlibrary.cron): send the next lesson
// to everyone due (lib/course.ts has the schedule). ?dry=1 only counts who is due.
// Resend allows a couple of requests a second, so sends are spaced out.
const GAP_MS = 600

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const authHeader = req.headers.authorization
  const expected = `Bearer ${env.cronSecret}`
  if (!authHeader || !env.cronSecret ||
      authHeader.length !== expected.length ||
      !timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected))) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const due = await dueSubscribers(COURSE_DAILY_CAP)
  if (req.query.dry === '1') return res.status(200).json({ dry: true, due: due.length })

  const runDate = new Date().toISOString().slice(0, 10)
  const claim = await queryOne<{ job: string }>(
    `INSERT INTO cron_runs (job, run_date) VALUES ('course-email', $1)
     ON CONFLICT (job, run_date) DO NOTHING
     RETURNING job`,
    [runDate],
  )
  if (!claim) return res.status(200).json({ message: 'Already ran today', skipped: true })

  let sent = 0, failed = 0, skipped = 0
  for (const row of due) {
    try {
      const r = await sendNextLesson(row)
      if (r === 'sent') sent++
      else if (r === 'failed') failed++
      else skipped++
    } catch (err) {
      failed++
      Sentry.captureException(err)
    }
    await new Promise(r => setTimeout(r, GAP_MS))
  }

  await queryOne(
    `UPDATE cron_runs SET finished_at = now(), sent = $2, failed = $3 WHERE job = 'course-email' AND run_date = $1`,
    [runDate, sent, failed],
  )
  // Three small daily chores of our own. None may stop the lessons or change how the job is reported.
  await forgetOldNames().catch(err => Sentry.captureException(err))
  await forgetOldMemberDays().catch(err => Sentry.captureException(err))
  await sendWeeklyReport().catch(err => Sentry.captureException(err))
  // A failed send stays due and goes out tomorrow. Only a run where nothing got through counts as a failure for Healthchecks.
  const status = failed > 0 && sent === 0 ? 500 : 200
  return res.status(status).json({ due: due.length, sent, failed, skipped, ...(status === 500 ? { result: 'FAILED' } : {}) })
})
