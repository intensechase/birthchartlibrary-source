import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { withAdminAuth } from '@/lib/ssr'
import { query, queryCount } from '@/lib/db'
import { libraryStatus } from '@/lib/library-charts'
import { libraryOpenedToday } from '@/lib/library-limits'
import { QUALITY_BIO_SQL } from '@/lib/celebrities'
import DashboardLayout from '@/components/DashboardLayout'
import DayBars from '@/components/admin/DayBars'
import { memberOpens, type MemberOpens } from '@/lib/member-days'

// The owner's front page (12/30): what needs him, whether readers are coming, whether the site is well, then the tools.
// Every number has its own page behind it. Daily counts are the same ones as /admin/stats.

interface Member { id: string; email: string; created_at: string; hasChart: boolean }
interface Props {
  needs: { text: string; href: string }[]
  readers: { label: string; today: number; week: number; before: number }[]
  bars: { day: string; n: number }[]
  opens: MemberOpens | null
  site: { label: string; value: string; note: string; ok: boolean }[]
  coming: { id: string; title: string; date: string }[]
  totals: { profiles: number; library: number | null; articles: number; members: number; charts: number; course: number; newsletter: number }
  members: Member[]
}

const n = (x: number) => x.toLocaleString('en-US')
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export const getServerSideProps: GetServerSideProps<Props> = withAdminAuth(async () => {
  const BOISE = `(now() AT TIME ZONE 'America/Boise')::date`
  const [counts, requests, lessons, coming, members, profiles, articles, memberCount, charts, course, newsletter, library, opened, bars, opens] = await Promise.all([
    query<{ event: string; today: number; week: number; before: number }>(
      `SELECT event, coalesce(sum(n) FILTER (WHERE day = ${BOISE}), 0)::int AS today,
              coalesce(sum(n) FILTER (WHERE day > ${BOISE} - 7), 0)::int AS week,
              coalesce(sum(n) FILTER (WHERE day <= ${BOISE} - 7), 0)::int AS before
         FROM daily_counts WHERE day > ${BOISE} - 14 GROUP BY event`),
    queryCount(`SELECT count(*) FROM celebrity_requests WHERE status = 'pending'`),
    query<{ date: string; late: boolean; failed: number; finished: boolean }>(
      // Runs daily at 15:00 UTC: late means yesterday's never happened.
      `SELECT to_char(run_date, 'YYYY-MM-DD') AS date, run_date < (now() AT TIME ZONE 'UTC')::date - 1 AS late,
              coalesce(failed, 0)::int AS failed, finished_at IS NOT NULL AS finished
         FROM cron_runs WHERE job = 'course-email' ORDER BY run_date DESC LIMIT 1`),
    query<{ id: string; title: string; date: string }>(
      `SELECT id, title, to_char(publish_date AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS date FROM blog_articles
        WHERE published = true AND publish_date > now() ORDER BY publish_date LIMIT 5`),
    query<{ id: string; email: string; created_at: string; has_chart: boolean }>(
      `SELECT p.id, p.email, p.created_at, EXISTS (SELECT 1 FROM birth_charts b WHERE b.user_id = p.id) AS has_chart
         FROM profiles p ORDER BY p.created_at DESC LIMIT 10`),
    queryCount(`SELECT count(*) FROM celebrities WHERE ${QUALITY_BIO_SQL}`),
    queryCount('SELECT count(*) FROM blog_articles WHERE published = true AND publish_date <= now()'),
    queryCount('SELECT count(*) FROM profiles'),
    queryCount('SELECT count(*) FROM birth_charts'),
    queryCount('SELECT count(*) FROM course_subscribers WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL'),
    queryCount('SELECT count(*) FROM guest_subscribers WHERE unsubscribed_at IS NULL'),
    libraryStatus(),
    libraryOpenedToday(),
    // Every day since the first one counted (Dec 8, 2026), 30 at most; a day with none is a zero.
    query<{ day: string; n: number }>(
      `SELECT to_char(d, 'YYYY-MM-DD') AS day, coalesce(c.n, 0)::int AS n
         FROM generate_series(greatest(${BOISE} - 29, (SELECT min(day) FROM daily_counts WHERE event = 'chart_view')), ${BOISE}, interval '1 day') d
         LEFT JOIN daily_counts c ON c.day = d::date AND c.event = 'chart_view' ORDER BY d`),
    memberOpens(),
  ])

  const readers = ([
    ['Chart pages viewed', ['chart_view']], ['Readings opened', ['panel_open']],
    ['Charts made', ['chart_self', 'chart_someone', 'chart_calculator']], ['Came back within 7 days', ['returned_7']],
  ] as const).map(([label, events]) => {
    const rows = counts.filter(c => (events as readonly string[]).includes(c.event))
    const sum = (k: 'today' | 'week' | 'before') => rows.reduce((t, r) => t + r[k], 0)
    return { label, today: sum('today'), week: sum('week'), before: sum('before') }
  })

  const lesson = lessons[0]
  const lessonOk = !!lesson && lesson.finished && !lesson.late && !lesson.failed
  const limit = library?.dailyLimit ?? 0
  const used = opened.readers
  const nearLimit = used !== null && limit > 0 && used >= limit * 0.8
  const site = [
    { label: 'Library charts', ok: !!library && library.open > 0,
      value: library ? `${n(library.open)} open` : 'Not answering', note: library ? `${n(library.held)} hidden` : 'The list could not be read' },
    { label: 'Library charts opened today', ok: used !== null && !nearLimit,
      value: used === null ? 'Not counted' : `${n(used)} of ${n(limit)}`,
      note: used === null ? 'The visitor counter is not answering' : `Bots included. Search engines: ${n(opened.crawlers ?? 0)} more` },
    { label: 'Course emails', ok: lessonOk, value: lesson ? `Ran ${day(lesson.date)}` : 'Never ran',
      note: !lesson ? '' : lesson.failed ? `${n(lesson.failed)} failed` : lesson.finished ? 'No failures' : 'Did not finish' },
  ]

  const needs = [
    ...(requests ? [{ text: `${n(requests)} ${requests === 1 ? 'person has' : 'people have'} been asked for`, href: '/admin/requests' }] : []),
    ...(lessonOk ? [] : [{ text: 'The course emails need a look', href: '/admin/stats' }]),
    ...(nearLimit ? [{ text: `Library charts are close to today's limit`, href: '/admin/stats' }] : []),
    ...(coming.length ? [] : [{ text: 'No articles are scheduled', href: '/admin/articles' }]),
  ]

  return {
    props: {
      needs, readers, bars, opens, site, coming,
      totals: { profiles, library: library?.open ?? null, articles, members: memberCount, charts, course, newsletter },
      members: members.map(m => ({ id: m.id, email: m.email || 'Unknown', created_at: new Date(m.created_at).toISOString(), hasChart: m.has_chart })),
    },
  }
})

const TOOLS: [string, [string, string][]][] = [
  ['Write', [['/admin/articles/new', 'New article'], ['/admin/articles', 'All articles'], ['/admin/interpretations', 'Readings'], ['/admin/glossary', 'Glossary'], ['/admin/reading-room', 'Reading room'], ['/admin/social', 'Social captions']]],
  ['People in the library', [['/admin/celebrities', 'Profiles'], ['/admin/birth-times', 'Birth times'], ['/admin/requests', 'Requests']]],
  ['Readers', [['/admin/stats', 'Stats'], ['/admin/subscribers', 'Newsletter list'], ['/admin/audit-log', 'Sign-in log']]],
]

const HEAD = 'font-semibold text-lg mb-3'

export default function AdminPage({ needs, readers, bars, opens, site, coming, totals, members }: Props) {
  const facts: [string, number | null][] = [
    ['Written profiles', totals.profiles], ['Library charts', totals.library], ['Articles', totals.articles], ['Members', totals.members],
    ['Saved charts', totals.charts], ['Course readers', totals.course], ['Newsletter', totals.newsletter],
  ]
  return (
    <DashboardLayout>
      <Head>
        <title>Admin | Birth Chart Library</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
        <h1 className="font-display text-4xl tracking-wide">The front desk</h1>

        <section>
          <h2 className={HEAD}>Needs you</h2>
          {needs.length ? (
            <ul className="space-y-2">
              {needs.map(x => <li key={x.text}><Link href={x.href} className="card flex justify-between gap-4 hover:border-slate-400 transition-colors"><span>{x.text}</span><span aria-hidden="true">&rarr;</span></Link></li>)}
            </ul>
          ) : <p className="card">Nothing right now.</p>}
        </section>

        <section>
          <div className="flex items-baseline justify-between">
            <h2 className={HEAD}>Readers</h2>
            <Link href="/admin/stats" className="text-sm underline">Every day, all counts</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {readers.map(r => (
              <div key={r.label} className="card py-4">
                <p className="font-display text-3xl tracking-wide">{n(r.week)}</p>
                <p className="text-slate-500 text-sm">{r.label}</p>
                <p className="text-slate-400 text-xs mt-2">{n(r.today)} today</p>
                <p className="text-slate-400 text-xs">{n(r.before)} the week before</p>
              </div>
            ))}
          </div>
          <div className="mt-3"><DayBars label="Chart pages viewed each day" days={bars} /></div>
          {opens ? (
            <div className="card mt-3">
              <h3>Members who opened their own chart</h3>
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-3">
                {([['Last 7 days', opens.d7], ['Last 30 days', opens.d30], ['Last 90 days', opens.d90], ['On 2 or more days this month', opens.regulars]] as [string, number][]).map(([label, x]) => (
                  <div key={label} className="flex flex-col-reverse justify-end"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-2xl font-bold tabular-nums">{n(x)}</dd></div>
                ))}
              </dl>
              <p className="text-slate-500 text-sm mt-3">Out of {n(opens.members)} members, without you and your family. Counted since the end of December 2026.</p>
            </div>
          ) : null}
          <p className="text-slate-500 text-sm mt-2">Large numbers are the last 7 days. Some bots are counted, so read them as a trend.</p>
        </section>

        <section>
          <h2 className={HEAD}>The site</h2>
          <div className="card divide-y divide-slate-100">
            {site.map(s => (
              <div key={s.label} className="flex items-start justify-between gap-4 py-3">
                <div><p>{s.label}</p><p className="text-slate-500 text-sm">{s.note}</p></div>
                <span className={`shrink-0 text-sm px-2 py-0.5 rounded-full border ${s.ok ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-amber-50 text-amber-600 border-amber-200'}`}>{s.ok ? '' : 'Check: '}{s.value}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className={HEAD}>Coming up</h2>
          {coming.length ? (
            <div className="card divide-y divide-slate-100">
              {coming.map(a => (
                <Link key={a.id} href={`/admin/articles/${a.id}`} className="flex gap-4 py-3 hover:underline"><span className="text-slate-500 w-14 shrink-0">{day(a.date)}</span><span>{a.title}</span></Link>
              ))}
            </div>
          ) : <p className="card">No articles are scheduled.</p>}
        </section>

        <section>
          <h2 className={HEAD}>Tools</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {TOOLS.map(([group, links]) => (
              <div key={group} className="card">
                <h3 className="text-slate-500 text-sm mb-1">{group}</h3>
                <ul>{links.map(([href, label]) => <li key={href}><Link href={href} className="block py-2 hover:underline">{label}</Link></li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className={HEAD}>In the library</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4">
            {facts.map(([label, value]) => <div key={label}><dd className="font-display text-2xl tracking-wide">{value === null ? 'n/a' : n(value)}</dd><dt className="text-slate-500 text-sm">{label}</dt></div>)}
          </dl>
          {members.length ? (
            <details className="mt-6">
              <summary className="cursor-pointer">Newest members</summary>
              <div className="card mt-3 divide-y divide-slate-100">
                {members.map(m => (
                  <div key={m.id} className="flex items-center justify-between gap-4 py-2.5">
                    <div className="min-w-0"><p className="text-sm break-words">{m.email}</p><p className="text-xs text-slate-400">{day(m.created_at)}</p></div>
                    <span className="text-xs text-slate-500 shrink-0">{m.hasChart ? 'Has a chart' : 'No chart yet'}</span>
                  </div>
                ))}
              </div>
            </details>
          ) : null}
        </section>
      </main>
    </DashboardLayout>
  )
}
