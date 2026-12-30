import Link from 'next/link'
import Head from 'next/head'
import { SIGNS } from '@/lib/interpretations'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import SignRing from '@/components/redesign/SignRing'
import { DISC, GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import { SIGNS_INTRO, SIGNS_HOW, SIGN_ENTRIES } from '@/lib/redesign/signs-hub'
import { ogTopic } from '@/lib/share/og-url'

const ELEMENTS = ['Fire', 'Earth', 'Air', 'Water']
const MODES = [{ key: 'Cardinal', label: 'Starts' }, { key: 'Fixed', label: 'Holds' }, { key: 'Mutable', label: 'Adapts' }]

// Discs on the points that name them; the other points stay plain.
const signDisc = (s: string) => ({ color: GROUP_COLOR[SIGNS[s].element], icon: signIcon(s) })
const HOW_DISCS: Record<string, { color: string; icon: ReturnType<typeof signIcon> }[]> = {
  'Start, hold, adapt.': ['Aries', 'Taurus', 'Gemini'].map(signDisc),
  'Every sign has a planet in charge.': (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const).map(p => ({ color: DISC[p.toUpperCase()], icon: p })),
}

export default function ZodiacSignsPage() {
  const signNames = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']

  const breadcrumbs = breadcrumbSchema([
    { name: 'Home', url: 'https://birthchartlibrary.com' },
    { name: 'Zodiac Signs', url: 'https://birthchartlibrary.com/zodiac-signs' },
  ])
  // CollectionPage schema with ItemList of the 12 signs — helps Google
  // understand this hub indexes 12 sub-pillars (the per-sign pages).
  const collectionPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Zodiac Signs: Complete Guide to All 12 Signs',
    description: 'Explore all 12 zodiac signs: elements, modalities, ruling planets, and what they reveal about personality, strengths, growth, and compatibility.',
    url: 'https://birthchartlibrary.com/zodiac-signs',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: 12,
      itemListElement: signNames.map((name, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        url: `https://birthchartlibrary.com/zodiac-signs/${name.toLowerCase()}`,
      })),
    },
  }

  return (
    <>
      <Head>
        <title>The Twelve Zodiac Signs: Elements, Modes and What Each Sign Means</title>
        <meta name="description" content="Twelve signs come from two questions: what is it made of, and how does it move? The elements, the modes and all twelve signs, each with a famous chart." />
        <meta property="og:image" key="og:image" content={ogTopic('signs')} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(collectionPageSchema) }} />
      </Head>
      <main className="rdp"><div className="lrn aspage">
        {/* Owner 12/1: reworked from 12 tiles (docs/2026-12-01-HOUSES-HUB-PLAN.md, "Widened"). Copy in lib/redesign/signs-hub.ts. */}
        <LearnHero crumbs={[{ label: 'Learn', href: '/start#path' }, { label: 'Zodiac signs' }]} title="Zodiac signs" />
        <SignRing />

        {/* The two questions as a table: element down the side, way of moving across the top. */}
        <section className="lsec">
          <h2>Two questions, twelve signs</h2>
          {SIGNS_INTRO.map((t, i) => <p key={i}>{t}</p>)}
          <div className="sgrid" role="table" aria-label="The twelve signs by element and mode">
            <div role="row" className="sgr">
              <span role="columnheader" />
              {MODES.map(m => <span role="columnheader" key={m.key} className="sgh">{m.label}<small>{m.key}</small></span>)}
            </div>
            {ELEMENTS.map(el => (
              <div role="row" className="sgr" key={el}>
                <span role="rowheader" className="sge">{el}</span>
                {MODES.map(m => {
                  const name = signNames.find(n => SIGNS[n]?.element === el && SIGNS[n]?.modality === m.key)
                  return name ? (
                    <Link role="cell" key={m.key} href={`/zodiac-signs/${name.toLowerCase()}`} className="sgc">
                      <Disc disc={{ color: GROUP_COLOR[el], icon: signIcon(name) }} size={32} iconSize={18} />
                      <b>{name}</b>
                    </Link>
                  ) : <span role="cell" key={m.key} />
                })}
              </div>
            ))}
          </div>
        </section>

        <section className="lsec">
          <h2>How signs work</h2>
          <ul className="hhow">
            {SIGNS_HOW.map(h => <li key={h.lead}>{HOW_DISCS[h.lead] ? <span className="minis">{HOW_DISCS[h.lead].map(d => <Disc key={d.icon} disc={d} size={28} iconSize={17} />)}</span> : null}<b>{h.lead}</b> {h.text}</li>)}
          </ul>
        </section>

        <div className="invite top">
          <div>
            <h2>See all twelve in your chart</h2>
            <p>Make your chart to see which sign each of your planets landed in, not only the Sun.</p>
          </div>
          <div className="invite-acts">
            <Link href="/birth-chart?ref=signs-index" className="btn">Make my chart</Link>
            <Link href="/calculators/synastry" className="tlink">Compare two charts</Link>
          </div>
        </div>

        <section className="lsec">
          <h2>The twelve signs</h2>
          <ol className="hlist">
            {SIGN_ENTRIES.map(s => (
              <li key={s.name}>
                <Link href={`/zodiac-signs/${s.name.toLowerCase()}`} className="hhead">
                  <Disc disc={{ color: GROUP_COLOR[SIGNS[s.name]?.element ?? 'Fire'], icon: signIcon(s.name) }} size={44} iconSize={24} />
                  <span><b>{s.name}</b><small>{s.keys}</small></span>
                </Link>
                <p>{s.line} <span className="hold">{s.lilly}</span></p>
                <Link href={`/celebrity-birth-charts/${s.example.slug}`} className="hex">
                  <img src={`/api/img/${s.example.slug}`} alt="" width={40} height={40} loading="lazy" />
                  <span>{s.example.text}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <LessonNav />
        <NextLinks links={[
          { href: '/astrology-planets', title: 'The planets', sub: 'What each planet governs in a chart.' },
          { href: '/astrology-houses', title: 'The houses', sub: 'The twelve areas of life a chart covers.' },
          { href: '/rising-signs', title: 'Rising signs', sub: 'The sign on the horizon at birth: the first impression.' },
          { href: '/moon-signs', title: 'Moon signs', sub: 'The Moon’s sign at birth: what a person needs to feel at home.' },
          { href: '/compatibility', title: 'Sign compatibility', sub: 'How the twelve signs get along.' },
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'Your signs next to someone else’s.' },
        ]} />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
