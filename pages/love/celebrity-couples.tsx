import Head from 'next/head'
import Link from 'next/link'
import { GetStaticProps } from 'next'
import { useTabState } from '@/lib/use-tab-state'
import { query } from '@/lib/db'
import { getElementCombo, ELEMENT_SCORE } from '@/lib/interpretations/compatibility-helpers'
import { SIGN_ELEMENTS } from '@/lib/zodiac-colors'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { tierLabel } from '@/lib/tier'
import { COUPLE_LOVE_ARTICLES } from '@/lib/couple-slugs'
import { getCouples, type CoupleRow } from '@/lib/couples'
import { loveLive } from '@/lib/retired-love'
import { getServedCelebritySlugs } from '@/lib/celebrities'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import { isRange, type SynastryScore, type SynTier } from '@/lib/swisseph/synastry-score'
import { comparePair, dayOf } from '@/lib/swisseph/compare'
import { MatchBadge } from '@/components/redesign/SynastryView'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import { Face } from '@/components/redesign/HomePage'
import { ToolDoors } from '@/components/redesign/ChartTool'
import { ogTopic } from '@/lib/share/og-url'
import { compareTexts } from '@/lib/content/compare-texts'

interface Couple {
  name1: string; sign1: string; slug1: string; image1: string | null
  name2: string; sign2: string; slug2: string; image2: string | null
  status: string; notes: string
  compareSlug: string; loveSlug: string | null
  score: number; scoreLabel: string
  element1: string; element2: string
  // Stage 'tools': the real synastry tier (same as the compare page), or null
  // when a chart is missing.
  tier: SynTier | null; ease: number | null; range?: SynastryScore['range']
}

interface Props { current: Couple[]; past: Couple[] }

const sl = tierLabel

export const getStaticProps: GetStaticProps<Props> = async () => {
  // Fetch slugs that have images — uses /api/img/[slug] S3 proxy
  const rows = await query<{ slug: string }>(
    'SELECT slug FROM celebrities WHERE image_url IS NOT NULL'
  ).catch(() => [] as { slug: string }[])
  const imageSet = new Set(rows.map(r => r.slug))

  function toCouple(r: CoupleRow): Couple {
    const el1 = SIGN_ELEMENTS[r.sign1 ?? ''] || 'Fire'
    const el2 = SIGN_ELEMENTS[r.sign2 ?? ''] || 'Fire'
    const score = ELEMENT_SCORE[getElementCombo(el1, el2)] ?? 50
    const { slug1: s1, slug2: s2 } = r
    const cSlug = `${s1}-vs-${s2}`
    return {
      name1: r.name1, sign1: r.sign1 ?? '', slug1: s1, image1: imageSet.has(s1) ? `/api/img/${s1}` : null,
      name2: r.name2, sign2: r.sign2 ?? '', slug2: s2, image2: imageSet.has(s2) ? `/api/img/${s2}` : null,
      status: r.status, notes: r.notes,
      compareSlug: cSlug, loveSlug: loveLive(COUPLE_LOVE_ARTICLES[cSlug] ?? '') ? COUPLE_LOVE_ARTICLES[cSlug] ?? null : null,
      score, scoreLabel: sl(score),
      element1: el1, element2: el2,
      tier: null, ease: null,
    }
  }

  // A couple is shown if it has a /love article, or both people have a page for the
  // compare link (docs/TEMPLATE-CELEB-REMOVAL-PLAN.md).
  const served = await getServedCelebritySlugs()
  const all = (await getCouples()).map(toCouple)
    .filter(c => !!c.loveSlug || (served.has(c.slug1) && served.has(c.slug2)))
  await addTiers(all, served)
  return {
    props: { current: all.filter(c => c.status === 'current'), past: all.filter(c => c.status === 'past') },
    revalidate: 2592000,
  }
}

// The synastry tier for every couple whose two charts are public, scored the
// way the compare page scores them (birth time trusted only at AA, A or B).
async function addTiers(couples: Couple[], served: Set<string>) {
  const slugs = Array.from(new Set(couples.flatMap(c => [c.slug1, c.slug2]).filter(x => served.has(x))))
  const rows = await query<{ slug: string; chart_data: unknown; timed: boolean; d: string; lat: string | number | null; lng: string | number | null }>(
    `SELECT slug, chart_data, to_char(birth_date, 'YYYY-MM-DD') AS d, birth_lat AS lat, birth_lng AS lng,
            (birth_time IS NOT NULL AND metadata->>'rodden_rating' IN ('AA','A','B')) AS timed
     FROM celebrities WHERE slug = ANY($1) AND chart_data IS NOT NULL`, [slugs])
  const by = new Map(await Promise.all(rows.map(async r => {
    const chart = (typeof r.chart_data === 'string' ? JSON.parse(r.chart_data) : r.chart_data) as BirthChartData
    return [r.slug, { chart, timed: !!r.timed, day: r.timed ? undefined : await dayOf(chart, r.d, r.lat, r.lng) }] as const
  })))
  const texts = await compareTexts()
  for (const c of couples) {
    const a = by.get(c.slug1), b = by.get(c.slug2)
    if (!a || !b) continue
    const sc = comparePair(texts, a, b).score
    c.tier = sc.tier
    c.ease = sc.ease
    if (sc.range) c.range = sc.range
  }
}

export default function CelebrityCouplesPage(props: Props) {
  return <CouplesTool {...props} />
}

// ---------------------------------------------------------------------
// Stage 'tools': famous couples ranked by their real synastry tier, the same
// score the compare page shows. Smoothest first; a couple with a missing
// chart still links to its write-up.
// ---------------------------------------------------------------------

// "together 2021-present" -> "Together since 2021"; "dated 2021-2022" -> "Dated 2021 to 2022"
function noteText(n: string): string {
  const t = n.replace(/(\d{4})-present/g, 'since $1').replace(/(\d{4})-(\d{4})/g, '$1 to $2')
  return t ? t[0].toUpperCase() + t.slice(1) : ''
}

const byEase = (a: Couple, b: Couple) => (b.ease ?? -1) - (a.ease ?? -1)

function CoupleRow({ c }: { c: Couple }) {
  const href = c.loveSlug ? `/love/${c.loveSlug}` : `/celebrity-birth-charts/compare/${c.compareSlug}`
  return (
    <li>
      <Link href={href}>
        <span className="cfaces" aria-hidden="true">
          <Face name={c.name1} slug={c.slug1} sign={c.sign1} size={44} />
          <Face name={c.name2} slug={c.slug2} sign={c.sign2} size={44} />
        </span>
        <span className="rt"><b>{c.name1} and {c.name2}</b><small>{[noteText(c.notes), c.loveSlug ? 'Read their story' : 'Compare their charts'].filter(Boolean).join('. ')}</small></span>
        {c.tier && c.ease !== null
          ? <span className={`mt t-${c.tier}`} title={isRange({ tier: c.tier, range: c.range }) ? 'A birth time is not known, so the word has a range' : `Smoother than ${c.range ? 'about ' : ''}${c.ease}% of pairs of charts`}><MatchBadge score={{ tier: c.tier, range: c.range }} /><small>match</small></span>
          : null}
      </Link>
    </li>
  )
}

// Tier bands, smoothest first. Couples missing a chart go last, unscored.
const BANDS: { id: string; title: string; lede: string; tiers: (SynTier | null)[] }[] = [
  { id: 'smooth', title: 'Rare ease and Easy: the smoothest', lede: 'Charts that meet more easily than at least 80% of pairs.', tiers: ['S', 'A'] },
  { id: 'middle', title: 'Mixed: the middle', lede: 'The common case: some contacts help, some strain.', tiers: ['B'] },
  { id: 'friction', title: 'Some friction and Takes work', lede: 'More strain than most pairs. Friction is work, not a verdict.', tiers: ['C', 'D'] },
  { id: 'unscored', title: 'Not scored yet', lede: 'One of the two charts is not public yet, so there is no match yet.', tiers: [null] },
]

function CouplesTool({ current, past }: Props) {
  const [show, setShow] = useTabState<'current' | 'past'>('couples', 'current', v => v === 'current' || v === 'past')
  const total = current.length + past.length
  return (
    <>
      <Head>
        <title>Celebrity Couples Astrology: real charts compared | Birth Chart Library</title>
        <meta name="description" content={`${total} celebrity couples, each rated from Rare ease to Takes work for how their two birth charts meet, worked out from both whole charts, not just Sun signs.`} />
        <link rel="canonical" href="https://birthchartlibrary.com/love/celebrity-couples" key="canonical" />
        <meta property="og:title" content="Celebrity Couples Astrology: real charts compared" />
        <meta property="og:description" content={`${total} celebrity couples ranked by how their two birth charts meet.`} />
        <meta property="og:url" content="https://birthchartlibrary.com/love/celebrity-couples" />
        <meta property="og:image" key="og:image" content={ogTopic('love/couples')} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Compatibility', url: 'https://birthchartlibrary.com/compatibility' },
        { name: 'Celebrity Couples', url: 'https://birthchartlibrary.com/love/celebrity-couples' },
      ])) }} />
      <main className="rdp"><div className="lrn">
        <LearnHero crumbs={[{ label: 'Compatibility', href: '/compatibility' }, { label: 'Famous couples' }]} title="Famous couples">
          <p>{total} real couples, each rated from Rare ease to Takes work for how their two birth charts meet. It comes from both whole charts, not just Sun signs, and is the same score as every chart comparison on the site.</p>
          <p>The rating says how smoothly two charts meet, not whether a couple lasts. Tap a couple to see which contacts help and which strain.{[...current, ...past].some(c => isRange({ tier: c.tier ?? "B", range: c.range })) ? " A rating like Some friction to Mixed means a birth time is not known; those couples are listed by the middle of the day." : ""}</p>
        </LearnHero>
        <div className="chips filt" role="group" aria-label="Which couples">
          <button type="button" className="chip" aria-pressed={show === 'current'} onClick={() => setShow('current')}>Together <small>{current.length}</small></button>
          <button type="button" className="chip" aria-pressed={show === 'past'} onClick={() => setShow('past')}>Past couples <small>{past.length}</small></button>
        </div>
        {/* Both lists are in the HTML (every couple link crawlable); the chips only show one. */}
        {(['current', 'past'] as const).map(which => (
          <div key={which} hidden={show !== which}>
            {BANDS.map(band => {
              const rows = (which === 'current' ? current : past).filter(c => band.tiers.includes(c.tier)).sort(byEase)
              if (!rows.length) return null
              return (
                <section className="lsec" id={which === 'current' ? band.id : `past-${band.id}`} key={band.id}>
                  <h2>{band.title}</h2>
                  <p className="lede">{band.lede}</p>
                  <ul className="rank cpl">{rows.map(c => <CoupleRow key={c.compareSlug} c={c} />)}</ul>
                </section>
              )
            })}
          </div>
        ))}
        <ToolDoors title="Compare your own" only={['/calculators/synastry']} />
        <NextLinks links={[
          { href: '/compatibility', title: 'Sign compatibility', sub: 'Every pair of Sun signs' },
          { href: '/celebrity-birth-charts', title: 'Celebrity birth charts', sub: 'Every chart in the library' },
        ]} />
      </div></main>
    </>
  )
}
