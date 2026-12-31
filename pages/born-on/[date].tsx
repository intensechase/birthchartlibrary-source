import { ogTopic } from '@/lib/share/og-url'
import Head from 'next/head'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { NOINDEX_THIN } from '@/lib/thin-pages'
import type { HomePerson } from '@/lib/redesign/home-view'
import RedesignBornToday from '@/components/redesign/BornTodayPage'

// /born-on/<month>-<day>: the Born today page for any date (the date picker on /born-today lands here).
// Rebuilt 2026-12-07 on the redesign's BornTodayPage (docs/site/5-review-log.md, old layouts).

import { MONTHS, MONTH_DAYS, MONTH_LABELS, sunSignOf } from '@/lib/sun-sign-dates'

interface Props {
  slug: string
  dateLabel: string
  sign: string
  other: string | null
  people: HomePerson[]
  moreCount: number | null
  prev: { slug: string; label: string }
  next: { slug: string; label: string }
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' })

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const match = String(params?.date ?? '').match(/^([a-z]+)-(\d+)$/)
  if (!match) return { notFound: true }
  const m = MONTHS.indexOf(match[1])
  const day = parseInt(match[2])
  if (m === -1 || day < 1 || day > MONTH_DAYS[m]) return { notFound: true }

  // A leap year, so February 29 has a date to look around. Midday, because buildHomeView reads the day in
  // Eastern time: midnight UTC is still the day before there (12/20 to 12/30 every page named the wrong people).
  const { buildHomeView } = await import('@/lib/redesign/home-view')
  const home = await buildHomeView(new Date(Date.UTC(2024, m, day, 12)))
  const { sign, other } = sunSignOf(m + 1, day)
  const { libraryBirthdayCount } = await import('@/lib/library-charts')
  const moreCount = await libraryBirthdayCount(`${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`)

  const step = (delta: number) => {
    const d = new Date(Date.UTC(2024, m, day + delta))
    return { slug: `${MONTHS[d.getUTCMonth()]}-${d.getUTCDate()}`, label: `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCDate()}` }
  }
  return {
    props: { slug: `${MONTHS[m]}-${day}`, dateLabel: `${MONTH_LABELS[m]} ${day}`, sign, other, people: home.weekAll, moreCount, prev: step(-1), next: step(1) },
    revalidate: 604800,
  }
}

export default function BornOnDatePage({ slug, dateLabel, sign, other, people, moreCount, prev, next }: Props) {
  const url = `https://birthchartlibrary.com/born-on/${slug}`
  const today = people.filter(p => p.offset === 0).length
  const title = `Born on ${dateLabel}: ${sign} Birthdays and Famous Charts`
  const desc = `Born on ${dateLabel}? Most people born that day have the Sun in ${sign}. See ${today ? `the ${today} famous ${today === 1 ? 'person' : 'people'}` : 'famous people'} born on ${dateLabel} and that week, with their charts.`
  return (
    <>
      <Head>
        <title>{title}</title>
        {NOINDEX_THIN.bornOn && <meta name="robots" content="noindex,follow" />}
        <meta name="description" content={desc} />
        <link rel="canonical" href={url} key="canonical" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={url} />
        <meta property="og:image" key="og:image" content={ogTopic(`born-on/${slug}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Born today', url: 'https://birthchartlibrary.com/born-today' },
        { name: dateLabel, url },
      ])) }} />
      <main className="rdp">
        <RedesignBornToday dateLabel={dateLabel} people={people} moreCount={moreCount} when={`on ${dateLabel}`}>
          <p className="sub">
            Most people born on {dateLabel} have the Sun in <Link href={`/zodiac-signs/${sign.toLowerCase()}`}>{sign}</Link>.
            {other ? <> The Sun changes sign around this day, so some years it was still (or already) in <Link href={`/zodiac-signs/${other.toLowerCase()}`}>{other}</Link>: the year and birth time decide it. <Link href="/birth-chart">Check your own chart</Link>.</> : null}
          </p>
          <p className="sub"><Link href={`/born-on/${prev.slug}`}>{prev.label}</Link> · <Link href="/born-today">Today</Link> · <Link href={`/born-on/${next.slug}`}>{next.label}</Link></p>
        </RedesignBornToday>
      </main>
    </>
  )
}
