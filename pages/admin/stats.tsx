import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { withAdminAuth } from '@/lib/ssr'
import { query } from '@/lib/db'
import DashboardLayout from '@/components/DashboardLayout'
import { TALLY_EVENTS } from '@/lib/tally-events'
import { libraryStatus } from '@/lib/library-charts'
import { topNames, type NameLists } from '@/lib/daily-names'
import { LEVELS } from '@/lib/learn-path'

// Reader numbers (owner 12/7): the server's own daily counts (lib/tally.ts, no cookies,
// no people), the email course funnel (course_subscribers) and the lesson send job
// (cron_runs). Counts only: email addresses stay on /admin/subscribers.

const LABELS: Record<string, string> = {
  chart_view: 'Chart pages viewed', library_view: 'Of those, library charts', panel_open: 'Readings opened',
  chart_self: 'Own charts made', chart_someone: 'Charts made for someone else', chart_calculator: 'Calculator charts',
  first_chart: 'First chart in a browser', returned_7: 'Came back within 7 days', returned: 'Came back within 30 days',
  library_open: 'Library charts sent, bots included', library_crawl: 'Sent to search engines',
  course_signup: 'Course signups', course_confirmed: 'Course confirms', course_stopped: 'Course stops',
}
// What readers do first, then the rest. A count added later still shows, at the end.
const ORDER = [...Object.keys(LABELS), ...TALLY_EVENTS.filter(e => !(e in LABELS))]

interface Props {
  days: { day: string; counts: Record<string, number> }[]
  week: Record<string, [number, number]>
  course: { waiting: number; active: number; finished: number; stopped: number; total: number }
  levels: { name: string; from: number; to: number; readers: number }[]
  runs: { run_date: string; sent: number | null; failed: number | null; finished: boolean }[]
  names: NameLists | null
  library: { open: number; waiting: number; held: number; dailyLimit: number } | null
}

export const getServerSideProps: GetServerSideProps<Props> = withAdminAuth(async () => {
  const [rows, funnel, reach, runs, library, names] = await Promise.all([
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
    topNames(30),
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

  return { props: { days, week, course: funnel[0], levels, runs, library, names } }
})

function short(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

const HEAD = 'font-semibold text-lg mb-1'
const NOTE = 'text-slate-500 text-sm mb-3'
const n = (x: number) => x.toLocaleString('en-US')

function Box({ value, label, before }: { value: string; label: string; before?: string }) {
  return (
    <div className="card py-4">
      <p className="font-display text-2xl tracking-wide">{value}</p>
      <p className="text-slate-500 text-sm">{label}</p>
      {before === undefined ? null : <p className="text-slate-400 text-xs mt-1">{before} the week before</p>}
    </div>
  )
}

// A total for each name, longest first. Links go to the chart.
function Names({ title, note, rows, none }: { title: string; note: string; rows: { slug?: string; name: string; n: number }[]; none: string }) {
  return (
    <div className="card">
      <h3 className="font-semibold">{title}</h3>
      <p className="text-slate-500 text-sm mb-2">{note}</p>
      {rows.length ? (
        <ol>{rows.map(r => (
          <li key={r.slug ?? r.name} className="flex justify-between gap-4 py-1.5">
            <span className="min-w-0 break-words">{r.slug ? <Link prefetch={false} className="hover:underline" href={`/celebrity-birth-charts/${r.slug}`}>{r.name}</Link> : r.name}</span>
            <span className="tabular-nums text-slate-500">{n(r.n)}</span>
          </li>
        ))}</ol>
      ) : <p>{none}</p>}
    </div>
  )
}

const more = (now: number, was: number) => (now === was ? 'The same as' : now > was ? 'Up from' : 'Down from')
// The questions behind the numbers, answered in words (owner 12/30: "what are some things I should be curious about").
function questions(week: Props['week'], names: NameLists | null): { ask: string; answer: string; look: string }[] {
  const w = (e: string, i: 0 | 1) => week[e]?.[i] ?? 0
  const made = (i: 0 | 1) => w('chart_self', i) + w('chart_someone', i) + w('chart_calculator', i)
  const rate = (i: 0 | 1) => (w('chart_view', i) ? Math.round((w('panel_open', i) / w('chart_view', i)) * 10) / 10 : 0)
  const miss = names?.misses[0], open = names?.charts[0], from = names?.from[0]
  return [
    { ask: 'Do people read, or only land?', answer: `${rate(0)} readings opened for each chart page. ${more(rate(0), rate(1))} ${rate(1)} the week before.`,
      look: 'Higher means people read past the first screen; bots pull it down. If it keeps falling, look at the top of the chart pages first.' },
    { ask: 'Do they go on to make their own chart?', answer: `${n(made(0))} made, from ${n(w('chart_view', 0))} chart pages viewed.`,
      look: 'This is the step the whole site leads to. Watch it after any change to the Make my chart buttons.' },
    { ask: 'Do they come back?', answer: `${n(w('returned_7', 0))} came back within 7 days. ${more(w('returned_7', 0), w('returned_7', 1))} ${n(w('returned_7', 1))} the week before.`,
      look: 'It only counts people who made a chart, so it stays small until more do.' },
    { ask: 'Who did they look for and not find?', answer: miss ? `Most often: ${miss.name}, ${n(miss.n)} ${miss.n === 1 ? 'time' : 'times'} in 30 days.` : 'Nobody yet.',
      look: 'The same name twice is worth a look. A name in another language is worth a note.' },
    { ask: 'Whose profile should I write next?', answer: open ? `${open.name} is the most opened chart without one, ${n(open.n)} ${open.n === 1 ? 'time' : 'times'} in 30 days.` : 'No library chart has been counted yet.',
      look: 'Readers are choosing for you. Start at the top of that list.' },
    { ask: 'Who is sending readers?', answer: from ? `${from.name} sent the most, ${n(from.n)} ${from.n === 1 ? 'visit' : 'visits'} in 30 days.` : 'No outside site has been counted yet.',
      look: 'After an email or a post, see whether that site appears here within a few days.' },
  ]
}

export default function AdminStatsPage({ days, week, course, levels, runs, library, names }: Props) {
  const seen = ORDER.filter(e => week[e] && (week[e][0] || week[e][1]))
  const quiet = ORDER.filter(e => !seen.includes(e) && !e.startsWith('library_'))
  const columns = ORDER.filter(e => days.some(d => d.counts[e]))
  const perView = (w: 0 | 1) => { const v = week.chart_view?.[w] ?? 0; return v ? String(Math.round(((week.panel_open?.[w] ?? 0) / v) * 10) / 10) : '0' }
  const last = runs[0]
  return (
    <DashboardLayout>
      <Head><title>Stats | Admin</title><meta name="robots" content="noindex, nofollow" /></Head>
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
        <header>
          <h1 className="font-display text-4xl tracking-wide mb-2">Stats</h1>
          <p className="text-slate-500 text-sm">Counted on our own server, with no names. Your visits and your family&apos;s aren&apos;t counted, in any browser where one of you has signed in. Some bots are, so read these as a trend. Days are Boise time.</p>
        </header>

        <section>
          <h2 className={HEAD}>Questions worth asking</h2>
          <dl className="card divide-y divide-slate-100 mt-3">
            {questions(week, names).map(q => (
              <div key={q.ask} className="py-4"><dt className="font-semibold">{q.ask}</dt><dd className="mt-1">{q.answer}</dd><dd className="text-slate-500 text-sm mt-1">{q.look}</dd></div>
            ))}
          </dl>
          <p className="text-slate-500 text-sm mt-3">Small numbers jump around. Wait for two or three weeks in the same direction before you change anything.</p>
        </section>

        <section>
          <h2 className={HEAD}>The last 7 days</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
            {seen.map(e => <Box key={e} value={n(week[e][0])} label={LABELS[e] ?? e} before={n(week[e][1])} />)}
            <Box value={perView(0)} label="Readings opened per chart page" before={perView(1)} />
          </div>
          {quiet.length ? <p className="text-slate-500 text-sm mt-3">None in two weeks: {quiet.map(e => (LABELS[e] ?? e).toLowerCase()).join(', ')}.</p> : null}
        </section>

        {library ? (
          <section>
            <h2 className={HEAD}>Library charts</h2>
            <p className={NOTE}>Birth charts without a written profile. They rest for the day after {n(library.dailyLimit)} openings, bots included, and you get an email if that happens.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Box value={n(library.open)} label="Open to readers" />
              {library.waiting ? <Box value={n(library.waiting)} label="Loaded, not open yet" /> : null}
              <Box value={n(library.held)} label="Hidden" />
              <Box value={n(days[0].counts.library_view ?? 0)} label="Viewed today" />
            </div>
          </section>
        ) : null}

        {names ? (
          <section>
            <h2 className={HEAD}>By name, last 30 days</h2>
            <p className={NOTE}>Counted since December 30, 2026. Totals only, kept for 90 days. Readers who declined cookies aren&apos;t in here.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Names title="Most opened, no profile yet" note="Whose profile to write next." rows={names.charts} none="None yet." />
              <Names title="Most opened profiles" note="The pages to keep in good shape." rows={names.profiles} none="None yet." />
              <Names title="Searches that found nobody" note="Who is missing, and how people spell." rows={names.misses} none="None yet." />
              <Names title="Where readers came from" note="Other sites that sent a visit." rows={names.from} none="None yet." />
            </div>
          </section>
        ) : null}

        <section>
          <h2 className={HEAD}>Last 30 days</h2>
          <p className={NOTE}>Chart pages and readings have been counted since December 8. Slide the table sideways to see every column.</p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Daily counts for the last 30 days">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 align-bottom">
                  <th scope="col" className="py-1 pr-4">Day</th>
                  {columns.map(e => <th key={e} scope="col" className="pr-4 font-normal text-xs min-w-[4.5rem]">{LABELS[e] ?? e}</th>)}
                </tr>
              </thead>
              <tbody>
                {days.map(d => (
                  <tr key={d.day} className="border-t border-slate-200 dark:border-slate-700">
                    <th scope="row" className="py-1.5 pr-4 whitespace-nowrap font-normal text-left">{short(d.day)}</th>
                    {columns.map(e => <td key={e} className="pr-4 tabular-nums">{d.counts[e] ? n(d.counts[e]) : ''}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={HEAD}>Email course</h2>
          {course.total ? (
            <>
              <p className={NOTE}>The 47 lessons by email, two a week.</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                {([['Waiting to confirm', course.waiting], ['Getting lessons', course.active], ['Finished the path', course.finished], ['Stopped', course.stopped]] as const).map(([label, x]) => <Box key={label} value={n(x)} label={label} />)}
              </div>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-slate-500"><th scope="col" className="py-1">Level</th><th scope="col">Lessons</th><th scope="col">Readers here</th></tr></thead>
                <tbody>
                  {levels.map(l => (
                    <tr key={l.name} className="border-t border-slate-200 dark:border-slate-700"><td className="py-1.5">{l.name}</td><td>{l.from} to {l.to}</td><td>{l.readers}</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : <p className="card">Nobody has signed up yet. <Link className="underline" href="/course">See the signup page</Link></p>}
          <details className="mt-4">
            <summary className="cursor-pointer">{last ? `The daily send last ran ${short(last.run_date)}${last.failed ? `, with ${n(last.failed)} failed` : last.finished ? ', with no failures' : ' and did not finish'}` : 'The daily send has never run'}</summary>
            <table className="w-full text-sm mt-3">
              <thead><tr className="text-left text-slate-500"><th scope="col" className="py-1">Day</th><th scope="col">Sent</th><th scope="col">Failed</th><th scope="col">Finished</th></tr></thead>
              <tbody>
                {runs.map(r => (
                  <tr key={r.run_date} className="border-t border-slate-200 dark:border-slate-700"><td className="py-1.5">{short(r.run_date)}</td><td>{r.sent ?? 0}</td><td className={r.failed ? 'text-red-500' : undefined}>{r.failed ?? 0}</td><td>{r.finished ? 'Yes' : 'No'}</td></tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>

        <details>
          <summary className="cursor-pointer">Finding the lessons in Google Analytics</summary>
          <div className="text-sm text-slate-500 space-y-2 mt-3">
            <p>A click on a lesson&apos;s Next link is sent as <b>lesson_next</b> with the lesson number, from readers who accepted cookies. Look under Reports, Engagement, Events.
              To see the numbers, add a custom dimension once: Admin, Custom definitions, event scoped, parameter <b>lesson</b>.</p>
            <p>Visits from course emails are tagged <b>utm_source=course</b> (Reports, Acquisition, Traffic acquisition).</p>
          </div>
        </details>
      </main>
    </DashboardLayout>
  )
}
