import Link from 'next/link'
import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import { HOUSES, PLANETS } from '@/lib/interpretations'
import { readings } from '@/lib/content/read'
import { hubTexts, must, type HouseHub } from '@/lib/content/hubs'
import { teaser } from '@/lib/teaser'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { SIGN_LIST, PLANET_KEYS } from '@/lib/constants'
import { SIGNS } from '@/lib/interpretations/signs'
import { BODY_ICON, DISC, HOUSE_KEYS, houseDisc } from '@/lib/redesign/astro'
import { Facts, Fold, LearnHero, NextLinks, PrevNext, Prose, RealCharts } from '@/components/redesign/Learn'
import SectionStrip from '@/components/redesign/SectionStrip'
import { REAL_CHARTS } from '@/lib/real-charts'
import { ogTopic } from '@/lib/share/og-url'

const naturalSigns = SIGN_LIST

function ordinal(n: number): string {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`
}

interface HousePageProps {
  house: string
  num: number
  houseName: string
  title: string
  description: string
  prev: number
  next: number
  prevName: string
  nextName: string
  // Opening of each planet's entry for this house; full text on /interpretations only
  teasers: Record<string, string>
  // About / in depth / axis / empty-house texts, from the database (lib/content/hubs.ts, 12/11)
  hub: HouseHub
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: Array.from({ length: 12 }, (_, i) => ({ params: { house: String(i + 1) } })),
    fallback: false,
  }
}

export const getStaticProps: GetStaticProps<HousePageProps> = async (context) => {
  const house = context.params?.house as string
  const num = parseInt(house, 10)
  if (isNaN(num) || num < 1 || num > 12) return { notFound: true }
  const [inHouse, hubs] = await Promise.all([readings('planet_house'), hubTexts()])

  const info = HOUSES[num]
  if (!info) return { notFound: true }
  const hub = must(hubs.house(num), `house ${num}`)

  const prev = num > 1 ? num - 1 : 12
  const next = num < 12 ? num + 1 : 1

  return {
    props: {
      house,
      num,
      houseName: info.name,
      title: `${ordinal(num)} House in Astrology: Meaning & Planets | Birth Chart Library`,
      description: `What does the ${ordinal(num)} House mean in your birth chart? Explore its themes (${hub.keywords.join(', ')}) and what each planet means when placed here.`,
      prev,
      next,
      prevName: HOUSES[prev]?.name ?? '',
      nextName: HOUSES[next]?.name ?? '',
      hub,
      teasers: Object.fromEntries(PLANET_KEYS.filter(k => inHouse.text({ planet: k, house: num })).map(k => [k, teaser(inHouse.text({ planet: k, house: num }))])),
    },
  }
}

export default function HouseDetailPage({ house, num, houseName, title, description, prev, next, prevName, nextName, teasers, hub }: HousePageProps) {
  const info = HOUSES[num]
  if (!info) return null
  const naturalRuler = naturalSigns[num - 1]

  const shortDesc = hub.description.length > 280 ? hub.description.slice(0, 280).replace(/\s\S+$/, '') + '...' : hub.description
  const faqs = [
    { question: `What does the ${ordinal(num)} House represent in astrology?`, answer: shortDesc },
    { question: `What sign naturally rules the ${ordinal(num)} House?`, answer: `The ${ordinal(num)} House is naturally ruled by ${naturalRuler}, and shares thematic resonance with that sign's core qualities.` },
    { question: `What are the key themes of the ${ordinal(num)} House?`, answer: `The ${ordinal(num)} House governs ${hub.keywords.join(', ')}. Planets placed here are filtered through these themes in your natal chart.` },
  ]

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`https://birthchartlibrary.com/astrology-houses/${house}`} key="canonical" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`https://birthchartlibrary.com/astrology-houses/${house}`} />
        <meta property="og:type" content="article" />
        <meta property="og:image" key="og:image" content={ogTopic(`house/${num}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([{ name: 'Home', url: 'https://birthchartlibrary.com' }, { name: 'Houses', url: 'https://birthchartlibrary.com/astrology-houses' }, { name: info.name, url: `https://birthchartlibrary.com/astrology-houses/${house}` }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqs)) }} />
      {(() => {
        const ord = ordinal(num)
        const opp = num <= 6 ? num + 6 : num - 6
        const keys = HOUSE_KEYS[num].split(', ')
        const ruler = (SIGNS[naturalRuler]?.ruledBy ?? '').split(' (')[0]
        const kind = num % 3 === 1 ? 'Angular' : num % 3 === 2 ? 'Succedent' : 'Cadent'
        const love = [5, 7, 8].includes(num)
        return (
          <main className="rdp"><div className="lrn">
            <LearnHero crumbs={[{ label: 'Houses', href: '/astrology-houses' }, { label: `The ${ord} house` }]} disc={houseDisc(num)} kicker="Astrology house" title={`The ${ord} house`}>
              <p>The house of {keys.slice(0, -1).join(', ')} and {keys[keys.length - 1]}.</p>
            </LearnHero>

            <Facts items={[
              { label: 'Natural sign', value: naturalRuler, href: `/zodiac-signs/${naturalRuler.toLowerCase()}` },
              { label: 'Natural ruler', value: ruler, href: `/astrology-planets/${ruler.toLowerCase()}` },
              { label: 'Opposite house', value: `The ${ordinal(opp)}`, href: `/astrology-houses/${opp}` },
              { label: 'Kind', value: kind },
            ]} />

            <SectionStrip label={`The ${ord} house on this page`} sections={[
              { id: 'about', label: 'About' },
              ...(REAL_CHARTS[`/astrology-houses/${num}`] ? [{ id: 'real', label: 'Real charts' }] : []),
              { id: 'depth', label: 'In depth' },
              { id: 'axis', label: 'Axis' },
              { id: 'empty', label: 'Empty house' },
              { id: 'planets', label: 'Planets' },
            ]} />

            <Prose id="about" title={`About the ${ord} house`} text={hub.description}>
              {/* Pilot on one house (site review #5, 12/26). */}
              {num === 8 ? <p className="askline">Is anything in your 8th house? <Link href="/birth-chart?ref=house-8-top">Look at your own chart</Link>. You&rsquo;ll need your birth time.</p> : null}
            </Prose>
            <RealCharts path={`/astrology-houses/${num}`} />
            <Prose id="depth" title="In depth" text={hub.inDepth} />
            <Prose id="axis" title={`The ${ord} and ${ordinal(opp)} house axis`} text={hub.oppositeAxis} />
            <Prose id="empty" title={`An empty ${ord} house`} text={hub.emptyHouse} />

            <section className="lsec" id="planets">
              <h2>Planets in the {ord} house</h2>
              <p className="lede">What each planet brings when it sits here. Open one to read it.</p>
              {PLANET_KEYS.map(key => {
                const text = teasers[key]
                const planet = PLANETS[key]
                if (!text || !planet) return null
                return (
                  <Fold key={key} title={`${planet.name} in the ${ord} house`} disc={{ color: DISC[key] ?? DISC.RISING, icon: BODY_ICON[key] }}>
                    <p>{text}</p>
                    <Link className="go" href={`/interpretations/${key.toLowerCase().replace('_', '-')}-in-house-${num}`}>Full entry: {planet.name} in the {ord} house</Link>
                    <Link className="go" href={`/astrology-planets/${key.toLowerCase()}`}>All about {planet.name === 'Sun' || planet.name === 'Moon' ? `the ${planet.name}` : planet.name}</Link>
                  </Fold>
                )
              })}
            </section>

            <NextLinks links={[
              { href: '/astrology-interpretations', title: 'Interpretation library', sub: 'Every planet in every house and sign.' },
              ...(love ? [
                { href: '/calculators/synastry', title: 'Compare two charts', sub: 'Where one person\'s planets land in the other\'s houses.' },
                { href: num === 7 ? '/compatibility' : '/love/celebrity-couples', title: num === 7 ? 'Sign compatibility' : 'Famous couples', sub: num === 7 ? 'How the twelve signs get along.' : 'Real couples, read chart by chart.' },
              ] : [
                { href: `/zodiac-signs/${naturalRuler.toLowerCase()}`, title: naturalRuler, sub: `The sign that naturally fits the ${ord} house.` },
                { href: '/astrology-houses', title: 'All twelve houses', sub: 'The full wheel, self to the hidden.' },
              ]),
              { href: '/birth-chart?ref=house-page', title: 'Your free birth chart', sub: 'Needs a birth time to place the houses.' },
            ]} />

            <PrevNext prev={{ href: `/astrology-houses/${prev}`, label: `The ${ordinal(prev)} house` }} next={{ href: `/astrology-houses/${next}`, label: `The ${ordinal(next)} house` }} />
          </div></main>
        )
      })()}
    </>
  )
}
