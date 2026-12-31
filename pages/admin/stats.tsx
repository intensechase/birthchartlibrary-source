import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { withAdminAuth } from '@/lib/ssr'
import { query } from '@/lib/db'
import DashboardLayout from '@/components/DashboardLayout'
import { TALLY_EVENTS } from '@/lib/tally-events'
import { libraryStatus } from '@/lib/library-charts'
import { LEVELS } from '@/lib/learn-path'

// Reader numbers (owner 12/7): the server's own daily counts (lib/tally.ts, no cookies,
// no people), the email course funnel (course_subscribers) and the lesson send job
// (cron_runs). Counts only: email addresses stay on /admin/subscribers.

const LABELS: Record<string, string> = {
  chart_self: 'Charts (own)', chart_someone: 'Charts (someone else)', chart_calculator: 'Calculator charts',
  first_chart: 'First chart in a browser', returned: 'Came back within 30 days', returned_7: 'Came back within 7 days',
  chart_view: 'Chart pages viewed', library_view: 'Of those, without a profile', panel_open: 'Panels opened',
  course_signup: 'Course signups', course_confirmed: 'Course confirms', course_stopped: 'Course stops',
}

interface Props {
  days: { day: string; counts: Record<string, number> }[]
  week: Record<string, [number, number]>
  course: { waiting: number; active: number; finished: number; stopped: number; total: number }
  levels: { name: string; from: number; to: number; readers: number }[]
  runs: { run_date: string; sent: number | null; failed: number | null; finished: boolean }[]
  library: { open: number; waiting: number; held: number; dailyLimit: number } | null
}

export const getServerSideProps: GetServerSideProps<Props> = withAdminAuth(async () => {
  const [rows, funnel, reach, runs, library] = await Promise.all([
    query<{ day: string; event: string; n: number }>(
      `SELECT to_char(day, 'YYYY-MM-DD') AS day, event, n FROM daily_counts
        WHERE day >= (now() AT TIME ZONE 'America/Boise')::date - 29 ORDER BY day DESC`),
    query<{ waiting: number; active: number; finished: number; stopped: number; total: number }>(
      `SELECT count(*) FILTER (WHERE confirmed_at IS NULL AND unsubscribed_at IS NULL)::int AS waiting,
              count(*) FILTER (WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL AND finished_at IS NULL)::int AS active,
              count(*) FILTER (WHERE finished_at IS NOT NULL AND unsubscribed_at IS NULL)::int AS finished,
              count(*) FILTER (WHERE unsubscribed_at IS NOT NULL)::int AS stopped,
              count(*)::int AS total
         FROM course_subscribers`),
    query<{ lessons_sent: number; n: number }>(
      `SELECT lessons_sent, count(*)::int AS n FROM course_subscribers
        WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL GROUP BY lessons_sent`),
    query<{ run_date: string; sent: number | null; failed: number | null; finished: boolean }>(
      `SELECT to_char(run_date, 'YYYY-MM-DD') AS run_date, sent, failed, finished_at IS NOT NULL AS finished
         FROM cron_runs WHERE job = 'course-email' ORDER BY run_date DESC LIMIT 10`),
    libraryStatus(),
  ])

  // 30 days, newest first, every day shown even when nothing happened.
  const byDay: Record<string, Record<string, number>> = {}
  for (const r of rows) (byDay[r.day] ||= {})[r.event] = r.n
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Boise' }))
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { day: key, counts: byDay[key] ?? {} }
  })
  const week: Record<string, [number, number]> = {}
  for (const e of TALLY_EVENTS) {
    const sum = (a: number, b: number) => days.slice(a, b).reduce((t, d) => t + (d.counts[e] ?? 0), 0)
    week[e] = [sum(0, 7), sum(7, 14)]
  }

  // Where active readers are: lessons sent so far, grouped by path level.
  let start = 1
  const levels = LEVELS.map(l => {
    const count = l.lessons.filter(x => !x.soon).length
    const from = start, to = start + count - 1
    start = to + 1
    const readers = reach.filter(r => r.lessons_sent >= from && r.lessons_sent <= to).reduce((t, r) => t + r.n, 0)
    return { name: l.name, from, to, readers }
  })

  return { props: { days, week, course: funnel[0], levels, runs, library } }
})

function short(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export default function AdminStatsPage({ days, week, course, levels, runs, library }: Props) {
  const events = TALLY_EVENTS as readonly string[]
  return (
    <DashboardLayout>
      <Head><title>Reader numbers | Admin</title></Head>
      <main className="max-w-5xl mx-auto px-4 py-10 space-y-10">
        <header>
          <h1 className="font-display text-3xl tracking-wide mb-1">Reader numbers</h1>
          <p className="text-slate-500 text-sm">Counted on the server: no cookies needed, no names, no bots for the course (signups pass the
            Turnstile check). Your own charts are not counted. Days are Boise time.</p>
        </header>

        <section>
          <h2 className="font-semibold mb-3">This week and last</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {events.map(e => (
              <div key={e} className="card">
                <p className="font-display text-2xl tracking-wide">{week[e][0]}</p>
                <p className="text-slate-500 text-xs">{LABELS[e] ?? e}</p>
                <p className="text-slate-400 text-xs mt-1">last week {week[e][1]}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-semibold mb-1">The app, in three numbers</h2>
          <p className="text-slate-500 text-sm mb-3">Game plan 2d. Charts made, how deep people read, whether they come back.
            Bots that run scripts count as chart views, so panels per view is a cautious (low) figure.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([
              ['Charts made', (w: number) => (week.chart_self?.[w] ?? 0) + (week.chart_someone?.[w] ?? 0)],
              ['Panels opened per chart view', (w: number) => { const v = week.chart_view?.[w] ?? 0; return v ? Math.round(((week.panel_open?.[w] ?? 0) / v) * 10) / 10 : 0 }],
              ['Came back within 7 days', (w: number) => week.returned_7?.[w] ?? 0],
            ] as const).map(([label, f]) => (
              <div key={label} className="card">
                <p className="font-display text-2xl tracking-wide">{f(0)}</p>
                <p className="text-slate-500 text-xs">{label}</p>
                <p className="text-slate-400 text-xs mt-1">last week {f(1)}</p>
              </div>
            ))}
          </div>
        </section>

        {library ? (
          <section>
            <h2 className="font-semibold mb-1">Library charts</h2>
            <p className="text-slate-500 text-sm mb-3">Birth charts without a written profile. They rest for the day after {library.dailyLimit.toLocaleString('en-US')} openings,
              bots included, and you get an email if that happens.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {([['Open to readers', library.open], ['Loaded, not open yet', library.waiting], ['Hidden', library.held], ['Viewed today', days[0].counts.library_view ?? 0]] as const).map(([label, n]) => (
                <div key={label} className="card"><p className="font-display text-2xl tracking-wide">{n.toLocaleString('en-US')}</p><p className="text-slate-500 text-xs">{label}</p></div>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="font-semibold mb-1">Email course</h2>
          <p className="text-slate-500 text-sm mb-3">The 47 lessons by email, two a week. Addresses are on Newsletter Subscribers.</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
            {([['Waiting to confirm', course.waiting], ['Getting lessons', course.active], ['Finished the path', course.finished], ['Stopped', course.stopped], ['All signups', course.total]] as const).map(([label, n]) => (
              <div key={label} className="card"><p className="font-display text-2xl tracking-wide">{n}</p><p className="text-slate-500 text-xs">{label}</p></div>
            ))}
          </div>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Level</th><th>Lessons</th><th>Readers getting lessons here</th></tr></thead>
            <tbody>
              {levels.map(l => (
                <tr key={l.name} className="border-t border-slate-200 dark:border-slate-700">
                  <td className="py-1.5">{l.name}</td><td>{l.from} to {l.to}</td><td>{l.readers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="font-semibold mb-1">Lesson send job</h2>
          <p className="text-slate-500 text-sm mb-3">Runs daily at 15:00 UTC. A failed send stays due and goes out the next day.</p>
          {runs.length === 0 ? <p className="text-slate-500 text-sm">No runs yet.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500"><th className="py-1">Day</th><th>Sent</th><th>Failed</th><th>Finished</th></tr></thead>
              <tbody>
                {runs.map(r => (
                  <tr key={r.run_date} className="border-t border-slate-200 dark:border-slate-700">
                    <td className="py-1.5">{short(r.run_date)}</td><td>{r.sent ?? 0}</td><td className={r.failed ? 'text-red-500' : undefined}>{r.failed ?? 0}</td><td>{r.finished ? 'yes' : 'no'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section>
          <h2 className="font-semibold mb-3">Last 30 days</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="py-1 pr-3">Day</th>
                  {events.map(e => <th key={e} className="pr-3 font-normal text-xs">{LABELS[e] ?? e}</th>)}
                </tr>
              </thead>
              <tbody>
                {days.map(d => (
                  <tr key={d.day} className="border-t border-slate-200 dark:border-slate-700">
                    <td className="py-1.5 pr-3 whitespace-nowrap">{short(d.day)}</td>
                    {events.map(e => <td key={e} className="pr-3">{d.counts[e] ?? ''}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="text-sm text-slate-500 space-y-2">
          <h2 className="font-semibold text-slate-700 dark:text-slate-200">In Google Analytics</h2>
          <p>Clicks on a lesson&apos;s Next link are sent as <b>lesson_next</b> with the lesson number (47 means someone finished the path).
            Only readers who accepted cookies are counted. Find it under Reports, Engagement, Events. To see the lesson numbers in
            reports, add a custom dimension once: Admin, Custom definitions, event scoped, parameter <b>lesson</b>.</p>
          <p>Visits from course emails arrive tagged <b>utm_source=course</b> (Reports, Acquisition, Traffic acquisition, by session source).</p>
        </section>
      </main>
    </DashboardLayout>
  )
}
