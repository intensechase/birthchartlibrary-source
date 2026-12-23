import Link from 'next/link'
import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import { PLANETS } from '@/lib/interpretations'
import { readings } from '@/lib/content/read'
import { hubTexts, must, type PlanetHub } from '@/lib/content/hubs'
import { teaser } from '@/lib/teaser'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { PLANET_BOOKS } from '@/lib/interpretations/planet-books'
import { bookCoverUrl } from '@/lib/book-cover'
import { PLANET_KEYS, SIGN_LIST } from '@/lib/constants'
import SectionStrip from '@/components/redesign/SectionStrip'
import { SIGNS as SIGNS_INFO } from '@/lib/interpretations/signs'
import { BLOG_MOVED } from '@/lib/blog-moved'
import { BODY_ICON, BODY_KEYS, DISC, GROUP_COLOR, houseDisc, ordinal, signIcon } from '@/lib/redesign/astro'
import type { HomePerson } from '@/lib/redesign/home-view'
import { Facts, Fold, LearnHero, NextLinks, People, PrevNext, Prose } from '@/components/redesign/Learn'
import { ogTopic } from '@/lib/share/og-url'

const PLANET_LOVE_LINK: Partial<Record<string, { href: string; label: string; sub: string }>> = {
  SUN:   { href: '/compatibility', label: 'Sun Sign Compatibility', sub: 'How your Sun sign connects with every other sign' },
  MOON:  { href: '/love/moon-sign-compatibility', label: 'Moon Sign Compatibility', sub: 'The relationship layer Sun signs miss' },
  VENUS: { href: '/compatibility', label: 'Compatibility', sub: 'What Venus reveals about how you attract and connect' },
  MARS:  { href: '/love/celebrity-couples', label: 'Famous couples', sub: 'What Mars reveals about desire and pursuit in relationships' },
}

const PLANET_ARTICLES: Record<string, { slug: string; title: string }[]> = {
  SUN: [
    { slug: 'what-is-your-sun-sign-complete-guide', title: 'Your Complete Sun Sign Guide' },
    { slug: 'the-big-three-astrology-sun-moon-rising', title: 'The Big Three Explained: Sun, Moon & Rising' },
    { slug: 'sun-moon-rising-difference', title: 'Sun, Moon & Rising: What\'s the Difference?' },
  ],
  MOON: [
    { slug: 'what-your-moon-sign-says-about-your-emotional-life', title: 'What Your Moon Sign Says About Your Emotional Life' },
    { slug: 'the-big-three-astrology-sun-moon-rising', title: 'The Big Three Explained: Sun, Moon & Rising' },
    { slug: 'moon-sign-compatibility', title: 'Moon Sign Compatibility' },
  ],
  MERCURY: [
    { slug: 'mercury-in-your-birth-chart', title: 'Mercury in Your Birth Chart: How You Think & Communicate' },
    { slug: 'mercury-retrograde-meaning', title: 'Mercury Retrograde: What It Actually Is' },
    { slug: 'mercury-retrograde-survival-guide', title: 'Mercury Retrograde Survival Guide' },
  ],
  VENUS: [
    { slug: 'venus-in-your-birth-chart', title: 'Venus in Your Birth Chart: How You Love' },
    { slug: 'venus-in-every-sign', title: 'Venus in Every Sign' },
    { slug: 'venus-retrograde', title: 'Venus Retrograde' },
  ],
  MARS: [
    { slug: 'mars-in-your-birth-chart', title: 'Mars in Your Birth Chart: How You Take Action' },
    { slug: 'mars-in-every-sign', title: 'Mars in Every Sign' },
    { slug: 'mars-retrograde', title: 'Mars Retrograde' },
  ],
  JUPITER: [
    { slug: 'jupiter-in-your-birth-chart', title: 'Jupiter in Your Birth Chart: Luck & Growth' },
    { slug: 'the-jupiter-return', title: 'The Jupiter Return: Your Cycle of About 12 Years' },
    { slug: 'planetary-dignity-rulership-exaltation', title: 'Planetary Dignity: Rulership & Exaltation' },
  ],
  SATURN: [
    { slug: 'saturn-in-your-birth-chart', title: 'Saturn in Your Birth Chart: Where You Build' },
    { slug: 'saturn-return-explained', title: 'The Saturn Return Explained' },
    { slug: 'the-saturn-opposition', title: 'The Saturn Opposition: A Midlife Checkpoint' },
  ],
  URANUS: [
    { slug: 'outer-planets-uranus-neptune-pluto', title: 'The Outer Planets: Uranus, Neptune & Pluto' },
    { slug: 'retrograde-planet-in-birth-chart', title: 'Retrograde Planets in Your Birth Chart' },
    { slug: 'the-age-of-aquarius', title: 'The Age of Aquarius: What It Actually Means' },
  ],
  NEPTUNE: [
    { slug: 'outer-planets-uranus-neptune-pluto', title: 'The Outer Planets: Uranus, Neptune & Pluto' },
    { slug: 'retrograde-planet-in-birth-chart', title: 'Retrograde Planets in Your Birth Chart' },
    { slug: 'astrology-as-self-discovery-tool', title: 'How to Use Astrology as a Self-Discovery Tool' },
  ],
  PLUTO: [
    { slug: 'pluto-in-your-birth-chart', title: 'Pluto in Your Birth Chart: Transformation & Power' },
    { slug: 'outer-planets-uranus-neptune-pluto', title: 'The Outer Planets: Uranus, Neptune & Pluto' },
    { slug: 'retrograde-planet-in-birth-chart', title: 'Retrograde Planets in Your Birth Chart' },
  ],
  CHIRON: [
    { slug: 'chiron-in-astrology', title: 'Chiron in Your Birth Chart: Your Wound & Wisdom' },
    { slug: 'astrology-as-self-discovery-tool', title: 'How to Use Astrology as a Self-Discovery Tool' },
    { slug: 'how-to-read-your-birth-chart', title: 'How to Read Your Birth Chart (Step by Step)' },
  ],
  NORTH_NODE: [
    { slug: 'north-node-astrology-meaning', title: 'The North Node in Your Birth Chart' },
    { slug: 'how-to-read-your-birth-chart', title: 'How to Read Your Birth Chart (Step by Step)' },
    { slug: 'astrology-as-self-discovery-tool', title: 'How to Use Astrology as a Self-Discovery Tool' },
  ],
}

// Posts that now redirect (lib/blog-moved.ts) would only send the reader in a
// circle, often back to this same page, so they are left out.
const articlesFor = (key: string) => (PLANET_ARTICLES[key] ?? []).filter(a => !BLOG_MOVED[a.slug])

interface PlanetPageProps {
  planet: string
  key_: string
  planetName: string
  title: string
  description: string
  prevKey: string | null
  prevName: string | null
  nextKey: string | null
  nextName: string | null
  celebSignLabel: string
  people: HomePerson[]
  // Openings of this planet's entries (by sign name, by house number); the
  // full text is on /interpretations only
  signTeasers: Record<string, string>
  houseTeasers: Record<string, string>
  // About / mythology / transit / retrograde texts, from the database (lib/content/hubs.ts, 12/11)
  hub: PlanetHub
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: [],
    fallback: 'blocking',
  }
}

export const getStaticProps: GetStaticProps<PlanetPageProps> = async (context) => {
  const planet = context.params?.planet as string
  const key = planet.toUpperCase().replace(/-/g, '_') // north-node -> NORTH_NODE (celebrity cards link here; was a 404)
  const info = PLANETS[key]
  if (!info) return { notFound: true }
  const [inSign, inHouse, hubs] = await Promise.all([readings('planet_sign'), readings('planet_house'), hubTexts()])
  const hub = must(hubs.planet(key), `planet ${key}`)

  const idx = (PLANET_KEYS as readonly string[]).indexOf(key)
  const prev = idx > 0 ? PLANET_KEYS[idx - 1] : null
  const next = idx < PLANET_KEYS.length - 1 ? PLANET_KEYS[idx + 1] : null

  // Fetch celebrities — use the sign this planet rules
  const PLANET_RULES: Record<string, string> = {
    SUN: 'Leo', MOON: 'Cancer', MERCURY: 'Gemini', VENUS: 'Taurus', MARS: 'Aries',
    JUPITER: 'Sagittarius', SATURN: 'Capricorn', URANUS: 'Aquarius', NEPTUNE: 'Pisces',
    PLUTO: 'Scorpio', NORTH_NODE: 'Virgo', CHIRON: 'Virgo', LILITH: 'Scorpio',
  }
  const rulingSign = PLANET_RULES[key] || 'Aries'
  const celebSignLabel = key === 'MOON' ? `${rulingSign} Moon` : `${rulingSign} Sun`
  const signCol = key === 'MOON' ? 'moon_sign' : 'sun_sign'
  const { peopleWhere } = await import('@/lib/redesign/people')
  let people: HomePerson[] = []
  try { people = await peopleWhere(`${signCol} = $1`, [rulingSign]) } catch { people = [] }

  return {
    props: JSON.parse(JSON.stringify({
      planet,
      key_: key,
      planetName: info.name,
      // Bing 12/2: rank ~5 but few clicks; searches are "mars chart meaning", "chiron meaning
      // in birth chart". Title says that; description opens with the page's own first line.
      title: `${info.name} in Astrology: What It Means in Your Birth Chart | Birth Chart Library`,
      description: (() => {
        const k = BODY_KEYS[key]?.split(', ')
        const the = ['SUN', 'MOON', 'NORTH_NODE'].includes(key) ? `The ${info.name}` : info.name
        const lead = k ? `${the} stands for ${k.slice(0, -1).join(', ')} and ${k[k.length - 1]}. ` : ''
        return `${lead}What ${the.replace(/^The /, 'the ')} means in your birth chart, in each of the 12 signs and the 12 houses.`
      })(),
      prevKey: prev ? prev.toLowerCase() : null,
      prevName: prev ? (PLANETS[prev]?.name ?? null) : null,
      nextKey: next ? next.toLowerCase() : null,
      nextName: next ? (PLANETS[next]?.name ?? null) : null,
      celebSignLabel,
      people,
      hub,
      signTeasers: Object.fromEntries(SIGN_LIST.filter(s => inSign.text({ planet: key, sign: s })).map(s => [s, teaser(inSign.text({ planet: key, sign: s }))])),
      houseTeasers: Object.fromEntries(Array.from({ length: 12 }, (_, i) => i + 1).filter(h => inHouse.text({ planet: key, house: h })).map(h => [String(h), teaser(inHouse.text({ planet: key, house: h }))])),
    })),
    revalidate: 604800,
  }
}

const PLANET_RULES_SIGN: Record<string, string> = {
  SUN: 'Leo', MOON: 'Cancer', MERCURY: 'Gemini', VENUS: 'Taurus', MARS: 'Aries',
  JUPITER: 'Sagittarius', SATURN: 'Capricorn', URANUS: 'Aquarius', NEPTUNE: 'Pisces',
  PLUTO: 'Scorpio', NORTH_NODE: 'Virgo', CHIRON: 'Virgo', LILITH: 'Scorpio',
}

export default function PlanetDetailPage({ planet, key_, planetName, title, description, prevKey, prevName, nextKey, nextName, celebSignLabel, people, signTeasers, houseTeasers, hub }: PlanetPageProps) {
  const info = PLANETS[key_]
  if (!info) return null

  const ruledSign = PLANET_RULES_SIGN[key_]
  const shortDesc = hub.description.length > 250 ? hub.description.slice(0, 250).replace(/\s\S+$/, '') + '...' : hub.description
  const faqs = [
    { question: `What does ${planetName} represent in astrology?`, answer: shortDesc },
    { question: `What sign does ${planetName} rule?`, answer: `${planetName} rules ${ruledSign}. This rulership means ${planetName}'s energy is most naturally expressed through ${ruledSign}'s qualities.` },
    { question: `How does ${planetName} affect a birth chart?`, answer: `In a birth chart, ${planetName} shows where and how its archetype operates in your life. The sign ${planetName} is in colors its expression; the house it occupies shows the life area it most influences.` },
  ]

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`https://birthchartlibrary.com/astrology-planets/${planet}`} key="canonical" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`https://birthchartlibrary.com/astrology-planets/${planet}`} />
        <meta property="og:type" content="article" />
        <meta property="og:image" key="og:image" content={ogTopic(`planet/${key_.toLowerCase().replace(/_/g, '-')}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([{ name: 'Home', url: 'https://birthchartlibrary.com' }, { name: 'Planets', url: 'https://birthchartlibrary.com/astrology-planets' }, { name: info.name, url: `https://birthchartlibrary.com/astrology-planets/${planet}` }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqs)) }} />
      {(() => {
        const the = ['SUN', 'MOON', 'NORTH_NODE'].includes(key_) ? `The ${planetName}` : planetName
        const keys = (BODY_KEYS[key_] ?? '').split(', ')
        const classical = !['NORTH_NODE', 'CHIRON'].includes(key_)
        const ruledIdx = SIGN_LIST.indexOf(ruledSign)
        const books = PLANET_BOOKS[key_] ?? []
        const loveLink = PLANET_LOVE_LINK[key_]
        return (
          <main className="rdp"><div className="lrn">
            <LearnHero crumbs={[{ label: 'Planets', href: '/astrology-planets' }, { label: planetName }]} disc={{ color: DISC[key_] ?? DISC.RISING, icon: BODY_ICON[key_] }} kicker={classical ? 'Astrology planet' : 'Chart point'} title={the}>
              <p>{the} stands for {keys.slice(0, -1).join(', ')} and {keys[keys.length - 1]}.</p>
            </LearnHero>

            {classical && ruledIdx >= 0 ? (
              <Facts items={[
                { label: 'Rules', value: ruledSign, href: `/zodiac-signs/${ruledSign.toLowerCase()}` },
                { label: 'Natural house', value: `The ${ordinal(ruledIdx + 1)} house`, href: `/astrology-houses/${ruledIdx + 1}` },
              ]} />
            ) : null}

            <SectionStrip label={`${planetName} on this page`} sections={[
              { id: 'about', label: 'About' },
              { id: 'mythology', label: 'Mythology' },
              { id: 'transit', label: 'Transit' },
              ...(hub.retrograde ? [{ id: 'retrograde', label: 'Retrograde' }] : []),
              { id: 'signs', label: 'Signs' },
              { id: 'houses', label: 'Houses' },
              ...(classical && people.length ? [{ id: 'famous', label: 'Famous' }] : []),
              ...(books.length ? [{ id: 'books', label: 'Books' }] : []),
            ]} />

            <Prose id="about" title={`About ${the.replace(/^The /, 'the ')}`} text={hub.description} />
            <Prose id="mythology" title="In mythology" text={hub.mythology} />
            <Prose id="transit" title="As a transit" text={hub.asTransit} />
            {hub.retrograde ? <Prose id="retrograde" title={`${planetName} retrograde`} text={hub.retrograde} /> : null}

            <section className="lsec" id="signs">
              <h2>{planetName} in the signs</h2>
              <p className="lede">How each sign shapes {the.replace(/^The /, 'the ')}. Open one to read it.</p>
              {SIGN_LIST.map(sign => {
                const text = signTeasers[sign]
                if (!text) return null
                const el = SIGNS_INFO[sign]?.element ?? 'Fire'
                return (
                  <Fold key={sign} title={`${planetName} in ${sign}`} disc={{ color: GROUP_COLOR[el], icon: signIcon(sign) }}>
                    <p>{text}</p>
                    <Link className="go" href={`/interpretations/${key_.toLowerCase().replace('_', '-')}-in-${sign.toLowerCase()}`}>Full entry: {planetName} in {sign}</Link>
                    <Link className="go" href={`/zodiac-signs/${sign.toLowerCase()}`}>All about {sign}</Link>
                  </Fold>
                )
              })}
            </section>

            <section className="lsec" id="houses">
              <h2>{planetName} in the houses</h2>
              <p className="lede">Where in life {the.replace(/^The /, 'the ')} does its work.</p>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(h => {
                const text = houseTeasers[String(h)]
                if (!text) return null
                return (
                  <Fold key={h} title={`${planetName} in the ${ordinal(h)} house`} disc={houseDisc(h)}>
                    <p>{text}</p>
                    <Link className="go" href={`/interpretations/${key_.toLowerCase().replace('_', '-')}-in-house-${h}`}>Full entry: {planetName} in the {ordinal(h)} house</Link>
                    <Link className="go" href={`/astrology-houses/${h}`}>All about the {ordinal(h)} house</Link>
                  </Fold>
                )
              })}
            </section>

            {/* No people for the Node and Chiron: they rule no sign, so there is no honest list. */}
            {classical ? <People id="famous" title={`Famous ${celebSignLabel}s`} lede={`${the} rules ${celebSignLabel.split(' ')[0]}.`} people={people} more={key_ === 'MOON' ? undefined : { href: `/celebrity-birth-charts/sign/${celebSignLabel.split(' ')[0].toLowerCase()}`, label: `All ${celebSignLabel.split(' ')[0]} charts` }} /> : null}

            {books.length > 0 ? (
              <section className="lsec" id="books">
                <h2>Books about {the.replace(/^The /, 'the ')}</h2>
                <div className="books">
                  {books.map(book => (
                    <a key={book.amazonUrl} className="bk" href={book.amazonUrl} target="_blank" rel="noopener noreferrer nofollow">
                      {bookCoverUrl(book.amazonUrl) ? <img src={bookCoverUrl(book.amazonUrl)!} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} onLoad={e => { if (e.currentTarget.naturalWidth <= 1) e.currentTarget.style.display = 'none' }} /> : null}
                      <span><b>{book.title}</b><small>by {book.author}</small><span className="bl">{book.blurb}</span></span>
                    </a>
                  ))}
                </div>
                <p className="disclose">As an Amazon Associate, Birth Chart Library earns from qualifying purchases.</p>
              </section>
            ) : null}

            <NextLinks title="From the blog" links={articlesFor(key_).map(a => ({ href: `/blog/${a.slug}`, title: a.title.replace(' — ', ': ') }))} />

            <NextLinks links={[
              { href: '/birth-chart?ref=planet-page', title: `Where is your ${planetName}?`, sub: `Your free chart shows its sign, house and what it means for you.` },
              ...(key_ === 'SATURN' ? [{ href: '/calculators/saturn-return', title: 'When is your Saturn return?', sub: 'Your exact dates, from your birth date.' }] : []),
              { href: '/astrology-interpretations', title: 'Interpretation library', sub: 'All 288 placement readings, every planet in every sign and house.' },
              { href: '/astrology-aspects', title: 'The aspects', sub: `How ${the.replace(/^The /, 'the ')} talks to the other planets.` },
              ...(loveLink ? [{ href: loveLink.href, title: loveLink.label.replace(' & ', ' and ').replace('Sun Sign Compatibility', 'Sign compatibility').replace('Moon Sign Compatibility', 'Moon sign compatibility'), sub: loveLink.sub + '.' }] : []),
            ]} />

            <PrevNext prev={prevKey && prevName ? { href: `/astrology-planets/${prevKey}`, label: prevName } : null} next={nextKey && nextName ? { href: `/astrology-planets/${nextKey}`, label: nextName } : null} />
          </div></main>
        )
      })()}
    </>
  )
}
