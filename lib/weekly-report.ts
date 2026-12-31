// SERVER ONLY. Monday morning's front desk by email, to the owner only (owner 12/30). Called by the course-email job,
// so it needs no job of its own. Once a week at most: cron_runs keeps the claim.
import { query, queryOne } from '@/lib/db'
import { topNames } from '@/lib/daily-names'
import { sendOwnerWeekly } from '@/lib/emails'

export async function sendWeeklyReport(now = new Date()): Promise<'sent' | 'failed' | 'not today'> {
  if (new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'America/Boise' }).format(now) !== 'Monday') return 'not today'
  const claim = await queryOne<{ job: string }>(
    `INSERT INTO cron_runs (job, run_date) VALUES ('owner-weekly', $1) ON CONFLICT (job, run_date) DO NOTHING RETURNING job`, [now.toISOString().slice(0, 10)])
  if (!claim) return 'not today'
  const BOISE = `(now() AT TIME ZONE 'America/Boise')::date`
  // The seven full days before today, and the seven before those.
  const [counts, names, waiting] = await Promise.all([
    query<{ event: string; week: number; before: number }>(
      `SELECT event, coalesce(sum(n) FILTER (WHERE day >= ${BOISE} - 7), 0)::int AS week, coalesce(sum(n) FILTER (WHERE day < ${BOISE} - 7), 0)::int AS before
         FROM daily_counts WHERE day >= ${BOISE} - 14 AND day < ${BOISE} GROUP BY event`),
    topNames(7, 5),
    queryOne<{ n: number }>(`SELECT count(*)::int AS n FROM celebrity_requests WHERE status = 'pending'`),
  ])
  const sum = (events: string[], k: 'week' | 'before') => counts.filter(c => events.includes(c.event)).reduce((t, c) => t + c[k], 0)
  const line = (label: string, ...events: string[]) => ({ label, week: sum(events, 'week'), before: sum(events, 'before') })
  const ok = await sendOwnerWeekly({
    numbers: [
      line('Chart pages viewed', 'chart_view'), line('Readings opened', 'panel_open'),
      line('Charts made', 'chart_self', 'chart_someone', 'chart_calculator'), line('Came back within 7 days', 'returned_7'),
    ],
    lists: [
      { title: 'Most opened, no profile yet', rows: names?.charts ?? [] }, { title: 'Searches that found nobody', rows: names?.misses ?? [] },
      { title: 'Where readers came from', rows: names?.from ?? [] },
    ],
    waiting: waiting?.n ?? 0,
  })
  await query(`UPDATE cron_runs SET finished_at = now(), sent = $2, failed = $3 WHERE job = 'owner-weekly' AND run_date = $1`, [now.toISOString().slice(0, 10), ok ? 1 : 0, ok ? 0 : 1])
  return ok ? 'sent' : 'failed'
}
