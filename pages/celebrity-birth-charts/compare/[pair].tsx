import { ogCompare } from '@/lib/share/og-url'
import type { HouseOverlay } from '@/lib/swisseph/overlays'
import Head from 'next/head'
import Link from 'next/link'
import { readFileSync } from 'fs'
import path from 'path'
import type { GetStaticPaths, GetStaticProps } from 'next'
import { query } from '@/lib/db'
import { ADB_URL_SQL, isServedCelebrity } from '@/lib/celebrities'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import { tierText, type SynastryScore } from '@/lib/swisseph/synastry-score'
import { comparePair, dayOf } from '@/lib/swisseph/compare'
import type { SynastryAspect } from '@/lib/swisseph/synastry'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { COUPLE_ARTICLES } from '@/lib/couple-articles'
import { coupleNameToSlug } from '@/lib/couple-slugs'
import { REAL_CHARTS } from '@/lib/real-charts'
import { loveLive } from '@/lib/retired-love'
import SynastryView, { MatchBadge, type SynSide } from '@/components/redesign/SynastryView'
import { NextLinks } from '@/components/redesign/Learn'
import { Face } from '@/components/redesign/HomePage'
import { ToolDoors } from '@/components/redesign/ChartTool'
import { compareTexts } from '@/lib/content/compare-texts'

interface CelebData {
  name: string
  slug: string
  image_url: string | null
  bio: string | null
  sun_sign: string | null
  moon_sign: string | null
  rising_sign: string | null
  birth_date: string
  birth_city: string
  category: string | null
  adb?: string | null
}

interface Props {
  personA: CelebData
  personB: CelebData
  aspects: SynastryAspect[]
  overlays?: HouseOverlay[]
  score: SynastryScore | null
  missingChart?: string
  loveSlug?: string
  loveTitle?: string
  more: MoreCouple[]
  // false: a pair that isn't a couple (or a learning-page pair). Viewable and shareable, kept out of search:
  // any two public people make a page, and thousands of template pairings are thin content (owner 12/13).
  indexable: boolean
}

interface Born { birth_date: string; birth_lat: string | number | null; birth_lng: string | number | null }

interface MoreCouple { pair: string; nameA: string; nameB: string; score: Pick<SynastryScore, 'tier' | 'range'> }

// Says only what is known: no rising sign without a birth time, no sign that changed that day.
const signsLine = (p: CelebData) => {
  const s = [p.sun_sign && `${p.sun_sign} Sun`, p.rising_sign && `${p.rising_sign} Rising`].filter(Boolean)
  return s.length ? `${p.name}: ${s.join(', ')}. ` : ''
}

export default function CelebCompare({ personA, personB, aspects, overlays, score, missingChart, loveSlug, loveTitle, more, indexable }: Props) {
  const title = `${personA.name} & ${personB.name}: Birth Chart Comparison`
  const description = `How do ${personA.name} and ${personB.name} compare astrologically? ${signsLine(personA)}${signsLine(personB)}${score ? `Synastry: ${score.label}.` : ''}`
  const ogImage = ogCompare(personA.slug, personB.slug)
  const canonicalUrl = `https://birthchartlibrary.com/celebrity-birth-charts/compare/${personA.slug}-vs-${personB.slug}`

  const topAspects = aspects.slice(0, 8)

  const head = (
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl} key="canonical" />
        {indexable ? null : <meta name="robots" content="noindex" />}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" key="og:image" content={ogImage} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta property="og:url" content={canonicalUrl} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
          { name: 'Celebrity Birth Charts', url: 'https://birthchartlibrary.com/celebrity-birth-charts' },
          { name: `${personA.name} vs ${personB.name}`, url: canonicalUrl },
        ])) }} />
      </Head>
  )

  const side = (p: CelebData): SynSide => ({ name: p.name, slug: p.slug, sun: p.sun_sign, moon: p.moon_sign, rising: p.rising_sign, city: p.birth_city, adb: p.adb })
  const split = (k: string) => { const i = k.lastIndexOf('-vs-'); return [k.slice(0, i), k.slice(i + 4)] }
  return (
    <>
      {head}
      <main className="rdp"><div className="lrn">
        <SynastryView
          a={side(personA)} b={side(personB)}
          score={missingChart ? null : score}
          aspects={missingChart ? [] : topAspects}
          overlays={missingChart ? [] : overlays ?? []}
          total={aspects.length}
          crumbs={[{ label: 'Famous couples', href: '/love/celebrity-couples' }, { label: 'Chart comparison' }]}
          kicker="Chart comparison"
          lead={missingChart ? <p>There is no full birth chart for {missingChart} yet, so the two charts cannot be compared. Check back soon.</p> : undefined}
        >
          {loveSlug && loveTitle && !missingChart ? (
            <NextLinks id="story" title="The full story" links={[{ href: `/love/${loveSlug}`, title: `${loveTitle}: their charts in depth`, sub: 'History, context and what their charts say about them' }]} />
          ) : null}
        </SynastryView>
        {more.length ? (
          <section className="lsec" id="more">
            <div className="bandhead"><h2>More famous couples</h2><Link className="more" href="/love/celebrity-couples">All famous couples</Link></div>
            <ul className="rank cpl">
              {more.map(c => {
                const [sa, sb] = split(c.pair)
                return (
                  <li key={c.pair}>
                    <Link href={`/celebrity-birth-charts/compare/${c.pair}`}>
                      <span className="cfaces" aria-hidden="true"><Face name={c.nameA} slug={sa} size={44} /><Face name={c.nameB} slug={sb} size={44} /></span>
                      <span className="rt"><b>{c.nameA} and {c.nameB}</b><small>Compare their charts</small></span>
                      <span className={`mt t-${c.score.tier}`}><MatchBadge score={c.score} /><small>match</small></span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}
        <ToolDoors title="Compare your own" only={['/calculators/synastry']} />
      </div></main>
    </>
  )
}

export const getStaticPaths: GetStaticPaths = async () => {
  // Pre-generate featured celebrity couples
  const csvPath = path.join(process.cwd(), 'data', 'celebrity-couples.csv')
  const lines = readFileSync(csvPath, 'utf8').trim().split('\n').slice(1)

  const slugify = (name: string) =>
    name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  const paths: string[] = []
  for (const line of lines) {
    const [name1, name2] = line.split(',')
    if (name1 && name2) paths.push(`${slugify(name1.trim())}-vs-${slugify(name2.trim())}`)
  }

  return {
    paths: paths.map(pair => ({ params: { pair } })),
    fallback: 'blocking',
  }
}

// Pairs search engines may index: couples in data/celebrity-couples.csv, in list order, plus the pairs the
// learning pages link to. Read once per server process.
let INDEXABLE: Set<string> | null = null
function indexablePairs(): Set<string> {
  if (INDEXABLE) return INDEXABLE
  const lines = readFileSync(path.join(process.cwd(), 'data', 'celebrity-couples.csv'), 'utf8').trim().split(/\r?\n/).slice(1)
  const set = new Set<string>()
  for (const line of lines) {
    const [n1, n2] = line.split(',')
    if (n1?.trim() && n2?.trim()) set.add(`${coupleNameToSlug(n1)}-vs-${coupleNameToSlug(n2)}`)
  }
  for (const m of JSON.stringify(REAL_CHARTS).matchAll(/"compare":"([^"]+)"/g)) set.add(m[1])
  set.add('prince-harry-vs-prince-william')   // was a lesson 45 example until 12/30; stays open to search
  INDEXABLE = set
  return set
}

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const pair = params?.pair as string
  const indexable = indexablePairs().has(pair)
  const vsIndex = pair.lastIndexOf('-vs-')
  if (vsIndex === -1) return { notFound: true }

  const slug1 = pair.slice(0, vsIndex)
  const slug2 = pair.slice(vsIndex + 4)

  const [rows1, rows2] = await Promise.all([
    query<CelebData & { chart_data: unknown; bio_source: string | null; timed: boolean } & Born>(
      `SELECT name, slug, image_url, bio, sun_sign, moon_sign, CASE WHEN birth_time IS NOT NULL THEN rising_sign END AS rising_sign,
              to_char(birth_date, 'YYYY-MM-DD') AS birth_date, birth_lat, birth_lng, birth_city, category, chart_data, bio_source, ${ADB_URL_SQL},
              (birth_time IS NOT NULL AND metadata->>'rodden_rating' IN ('AA','A','B')) AS timed
       FROM celebrities WHERE slug = $1 LIMIT 1`,
      [slug1]
    ),
    query<CelebData & { chart_data: unknown; bio_source: string | null; timed: boolean } & Born>(
      `SELECT name, slug, image_url, bio, sun_sign, moon_sign, CASE WHEN birth_time IS NOT NULL THEN rising_sign END AS rising_sign,
              to_char(birth_date, 'YYYY-MM-DD') AS birth_date, birth_lat, birth_lng, birth_city, category, chart_data, bio_source, ${ADB_URL_SQL},
              (birth_time IS NOT NULL AND metadata->>'rodden_rating' IN ('AA','A','B')) AS timed
       FROM celebrities WHERE slug = $1 LIMIT 1`,
      [slug2]
    ),
  ])

  const rawA = rows1[0]
  const rawB = rows2[0]
  if (!rawA || !rawB) return { notFound: true }
  // Both people need a public page (docs/TEMPLATE-CELEB-REMOVAL-PLAN.md); a compare
  // page of template-bio celebrities is the same thin content we removed.
  if (!isServedCelebrity(rawA) || !isServedCelebrity(rawB)) return { notFound: true, revalidate: 86400 }

  const chartA = (typeof rawA.chart_data === 'string' ? JSON.parse(rawA.chart_data) : rawA.chart_data) as BirthChartData | null
  const chartB = (typeof rawB.chart_data === 'string' ? JSON.parse(rawB.chart_data) : rawB.chart_data) as BirthChartData | null

  const clean = (r: typeof rawA): CelebData => ({
    name: r.name, slug: r.slug, image_url: r.image_url, bio: r.bio,
    // Rising only from a time rated AA, A or B, the same rule the score uses.
    sun_sign: r.sun_sign, moon_sign: r.moon_sign, rising_sign: r.timed ? r.rising_sign : null,
    birth_date: r.birth_date, birth_city: r.birth_city, category: r.category, adb: r.adb ?? null,
  })

  if (!chartA || !chartB) {
    const missing = !chartA ? rawA.name : rawB.name
    return {
      props: { personA: clean(rawA), personB: clean(rawB), aspects: [], score: null, missingChart: missing, more: await moreCouples(pair), indexable },
      revalidate: 86400,
    }
  }

  const { aspects, score, overlays } = comparePair(
    await compareTexts(),
    { chart: chartA, timed: !!rawA.timed, day: rawA.timed ? undefined : await dayOf(chartA, rawA.birth_date, rawA.birth_lat, rawA.birth_lng) },
    { chart: chartB, timed: !!rawB.timed, day: rawB.timed ? undefined : await dayOf(chartB, rawB.birth_date, rawB.birth_lat, rawB.birth_lng) },
  )

  const article = COUPLE_ARTICLES[pair]
  const more = await moreCouples(pair)

  return {
    props: {
      personA: clean(rawA), personB: clean(rawB), aspects, score, overlays,
      ...(article && loveLive(article.slug) ? { loveSlug: article.slug, loveTitle: article.title } : {}),
      more, indexable,
    },
    revalidate: 604800,
  }
}

// Four other famous couples after this one in COUPLE_ARTICLES (wrapping), each
// with its synastry tier. Only couples whose two pages are public.
async function moreCouples(pair: string): Promise<MoreCouple[]> {
  const keys = Object.keys(COUPLE_ARTICLES)
  const at = keys.indexOf(pair)
  const picks = Array.from({ length: keys.length - 1 }, (_, k) => keys[(Math.max(at, 0) + 1 + k) % keys.length])
    .filter(k => k !== pair).slice(0, 8)
  const split = (k: string) => { const i = k.lastIndexOf('-vs-'); return [k.slice(0, i), k.slice(i + 4)] }
  const rows = await query<{ name: string; slug: string; chart_data: unknown; bio_source: string | null; timed: boolean } & Born>(
    `SELECT name, slug, chart_data, bio_source, to_char(birth_date, 'YYYY-MM-DD') AS birth_date, birth_lat, birth_lng,
            (birth_time IS NOT NULL AND metadata->>'rodden_rating' IN ('AA','A','B')) AS timed
     FROM celebrities WHERE slug = ANY($1)`, [picks.flatMap(split)])
  const by = new Map(rows.map(r => [r.slug, r]))
  const out: MoreCouple[] = []
  const texts = await compareTexts()
  for (const k of picks) {
    const [a, b] = split(k).map(x => by.get(x))
    if (!a || !b || !isServedCelebrity(a) || !isServedCelebrity(b)) continue
    const ca = (typeof a.chart_data === 'string' ? JSON.parse(a.chart_data) : a.chart_data) as BirthChartData
    const cb = (typeof b.chart_data === 'string' ? JSON.parse(b.chart_data) : b.chart_data) as BirthChartData
    const { score } = comparePair(
      texts,
      { chart: ca, timed: !!a.timed, day: a.timed ? undefined : await dayOf(ca, a.birth_date, a.birth_lat, a.birth_lng) },
      { chart: cb, timed: !!b.timed, day: b.timed ? undefined : await dayOf(cb, b.birth_date, b.birth_lat, b.birth_lng) },
    )
    out.push({ pair: k, nameA: a.name, nameB: b.name, score: { tier: score.tier, ...(score.range ? { range: score.range } : {}) } })
    if (out.length === 4) break
  }
  return out
}
