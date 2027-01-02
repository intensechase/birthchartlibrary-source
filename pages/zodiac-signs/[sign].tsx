import { aOrAn } from '@/lib/a-or-an'
import { useEffect } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import { SIGNS } from '@/lib/interpretations'
import { readings } from '@/lib/content/read'
import { hubTexts, must, type SignHub } from '@/lib/content/hubs'
import { teaser } from '@/lib/teaser'
import { getPairSlug } from '@/lib/interpretations/compatibility-helpers'
import { SIGN_BOOKS } from '@/lib/interpretations/sign-books'
import { bookCoverUrl } from '@/lib/book-cover'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { SIGN_LIST, PLANET_KEYS, PLANET_LABELS } from '@/lib/constants'
import SectionStrip from '@/components/redesign/SectionStrip'
import { BODY_ICON, DISC, GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import type { HomePerson } from '@/lib/redesign/home-view'
import { Facts, Fold, LearnHero, NextLinks, People, PrevNext, Prose, TileGrid } from '@/components/redesign/Learn'
import { ogTopic } from '@/lib/share/og-url'

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

interface FamousCeleb {
  name: string
  slug: string
  image_url: string | null
  category: string | null
}

interface SignPageProps {
  sign: string
  name: string
  title: string
  description: string
  famousCelebs: FamousCeleb[]
  people: HomePerson[]
  // Opening of each planet's entry; the full text is on /interpretations only
  teasers: Record<string, string>
  // About / mythology / love / shadow texts, from the database (lib/content/hubs.ts, 12/11)
  hub: SignHub
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: [],
    fallback: 'blocking',
  }
}

export const getStaticProps: GetStaticProps<SignPageProps> = async (context) => {
  const sign = context.params?.sign as string
  const name = capitalize(sign)
  const info = SIGNS[name]
  if (!info) return { notFound: true }
  const [inSign, hubs] = await Promise.all([readings('planet_sign'), hubTexts()])
  const hub = must(hubs.sign(name), `sign ${name}`)
  const teasers = Object.fromEntries(PLANET_KEYS.filter(p => inSign.text({ planet: p, sign: name })).map(p => [p, teaser(inSign.text({ planet: p, sign: name }))]))

  const { peopleWhere } = await import('@/lib/redesign/people')
  let people: HomePerson[] = []
  try { people = await peopleWhere('sun_sign = $1', [name]) } catch { people = [] }
  return {
    props: {
      sign, name, people, famousCelebs: [], teasers, hub,
      title: `${name} Zodiac Sign: Traits, Element, Ruling Planet | Birth Chart Library`,
      description: `Everything about ${name}: ${aOrAn(info.element)} sign ruled by ${info.ruledBy}. Explore ${name}'s personality traits, strengths, challenges, and what each planet means in ${name}.`,
    },
    revalidate: 604800,
  }
}

// Plain one-liners for the element FAQ (12/20: replaced 'associated with passion, drive, and spontaneous energy').
const ELEMENT_LINE: Record<string, string> = {
  Fire: 'Fire signs act first and sort out the feelings later.',
  Earth: 'Earth signs trust what they can touch and build slowly.',
  Air: 'Air signs think out loud and connect through ideas and talk.',
  Water: 'Water signs feel first and read the room before they act.',
}

const SIGN_DATES: Record<string, string> = {
  Aries: 'March 21 – April 19', Taurus: 'April 20 – May 20', Gemini: 'May 21 – June 20',
  Cancer: 'June 21 – July 22', Leo: 'July 23 – August 22', Virgo: 'August 23 – September 22',
  Libra: 'September 23 – October 22', Scorpio: 'October 23 – November 21',
  Sagittarius: 'November 22 – December 21', Capricorn: 'December 22 – January 19',
  Aquarius: 'January 20 – February 18', Pisces: 'February 19 – March 20',
}

const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`)

export default function SignDetailPage({ sign, name, title, description, famousCelebs, people, teasers, hub }: SignPageProps) {
  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).pintrk) {
      (window as any).pintrk('track', 'viewcategory', {
        event_id: `bcl-sign-${name}-${Date.now()}`,
        product_category: name,
      })
    }
  }, [name])

  const info = SIGNS[name]
  if (!info) return null
  const idx = SIGN_LIST.indexOf(name)
  const prevSign = SIGN_LIST[(idx - 1 + 12) % 12]
  const nextSign = SIGN_LIST[(idx + 1) % 12]
  const ruler = info.ruledBy.split(' (')[0]

  const faqs = [
    { question: `What dates are ${name}?`, answer: `${name} runs approximately from ${SIGN_DATES[name]}.` },
    { question: `What element is ${name}?`, answer: `${name} is ${aOrAn(info.element)} sign, with ${SIGN_LIST.filter(s => s !== name && SIGNS[s]?.element === info.element).join(' and ')}. ${ELEMENT_LINE[info.element] ?? ''}` },
    { question: `What planet rules ${name}?`, answer: `${name} is ruled by ${info.ruledBy}. In a birth chart, the sign and house of ${ruler} add to the reading of any planet in ${name}.` },
    { question: `What are ${name}'s key personality traits?`, answer: `People with strong ${name} placements tend to show ${hub.keywords.slice(0, 4).join(', ')} and ${hub.keywords[4]}. The usual stumbling block is ${hub.keywords[5]}.` },
  ]

  const elementArticle: Record<string, { slug: string; title: string }> = {
    Fire: { slug: 'fire-signs-aries-leo-sagittarius', title: 'Fire Signs: Aries, Leo & Sagittarius' },
    Earth: { slug: 'earth-signs-taurus-virgo-capricorn', title: 'Earth Signs: Taurus, Virgo & Capricorn' },
    Air: { slug: 'air-signs-gemini-libra-aquarius', title: 'Air Signs: Gemini, Libra & Aquarius' },
    Water: { slug: 'water-signs-cancer-scorpio-pisces', title: 'Water Signs: Cancer, Scorpio & Pisces' },
  }
  const seasonArticle: Partial<Record<string, { slug: string; title: string }>> = {
    Aries: { slug: 'aries-season-2026-what-to-expect', title: 'Aries Season 2026: Dates, Sky Events and Meaning' },
    Taurus: { slug: 'taurus-season-2026-what-to-expect', title: 'Taurus Season 2026: Dates, Sky Events and Meaning' },
    Gemini: { slug: 'gemini-season-2026', title: 'Gemini Season 2026: Dates, Sky Events and Meaning' },
    Cancer: { slug: 'cancer-season-2026', title: 'Cancer Season 2026: Dates, Sky Events and Meaning' },
    Leo: { slug: 'leo-season-2026', title: 'Leo Season 2026: Dates, Sky Events and Meaning' },
    Virgo: { slug: 'virgo-season-2026', title: 'Virgo Season 2026: Dates, Sky Events and Meaning' },
    Libra: { slug: 'libra-season-2026', title: 'Libra Season 2026: Dates, Sky Events and Meaning' },
    Scorpio: { slug: 'scorpio-season-2026', title: 'Scorpio Season 2026: Dates, Sky Events and Meaning' },
    Sagittarius: { slug: 'sagittarius-season-2026', title: 'Sagittarius Season 2026: Dates, Sky Events and Meaning' },
    Capricorn: { slug: 'capricorn-season-2026', title: 'Capricorn Season 2026: Dates, Sky Events and Meaning' },
    Aquarius: { slug: 'aquarius-season-2027', title: 'Aquarius Season 2027: Dates, Sky Events and Meaning' },
    Pisces: { slug: 'pisces-season-2027', title: 'Pisces Season 2027: Dates, Sky Events and Meaning' },
  }
  const articles = [
    // The "<sign>: The Complete Guide" posts now redirect here (lib/blog-moved.ts).
    elementArticle[info.element],
    seasonArticle[name] ?? { slug: 'the-big-three-astrology-sun-moon-rising', title: 'The Big Three: Sun, Moon and Rising' },
  ].filter(Boolean) as { slug: string; title: string }[]

  const books = SIGN_BOOKS[name] ?? []

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={`https://birthchartlibrary.com/zodiac-signs/${sign}`} key="canonical" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={`https://birthchartlibrary.com/zodiac-signs/${sign}`} />
        <meta property="og:type" content="article" />
        <meta property="og:image" key="og:image" content={ogTopic(`sign/${sign}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([{ name: 'Home', url: 'https://birthchartlibrary.com' }, { name: 'Zodiac Signs', url: 'https://birthchartlibrary.com/zodiac-signs' }, { name, url: `https://birthchartlibrary.com/zodiac-signs/${sign}` }])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqs)) }} />

      <main className="rdp"><div className="lrn">
        <LearnHero crumbs={[{ label: 'Signs', href: '/zodiac-signs' }, { label: name }]} disc={{ color: GROUP_COLOR[info.element], icon: signIcon(name) }} kicker="Zodiac sign" title={name}>
          <p>A {info.modality} {info.element} sign, known for {hub.keywords.slice(0, 3).join(', ')} and {hub.keywords[3]}.</p>
        </LearnHero>

        <Facts items={[
          { label: 'Dates', value: SIGN_DATES[name].replace(' \u2013 ', ' to ') },
          { label: 'Element', value: info.element },
          { label: 'Modality', value: info.modality },
          { label: 'Ruled by', value: info.ruledBy.replace(' (traditional), ', ' and ').replace(' (modern)', ''), href: `/astrology-planets/${ruler.toLowerCase()}` },
          { label: 'Natural house', value: `The ${ordinal(idx + 1)} house`, href: `/astrology-houses/${idx + 1}` },
          { label: 'Opposite sign', value: SIGN_LIST[(idx + 6) % 12], href: `/zodiac-signs/${SIGN_LIST[(idx + 6) % 12].toLowerCase()}` },
        ]} />

        <SectionStrip label={`${name} on this page`} sections={[
          { id: 'about', label: 'About' },
          { id: 'mythology', label: 'Mythology' },
          { id: 'love', label: 'Love' },
          { id: 'shadow', label: 'Shadow' },
          { id: 'planets', label: 'Planets' },
          ...(people.length ? [{ id: 'famous', label: 'Famous' }] : []),
          { id: 'compatibility', label: 'Compatibility' },
          ...(books.length ? [{ id: 'books', label: 'Books' }] : []),
        ]} />

        <Prose id="about" title={`About ${name}`} text={hub.description} />

        <Prose id="mythology" title={`${name} in mythology`} text={hub.mythology} />
        <Prose id="love" title={`${name} in love`} text={hub.inLove}>
          <Link className="go" href={`/compatibility/${sign}`}>{name} with every sign</Link>
        </Prose>
        <Prose id="shadow" title="Shadow and growth" text={hub.shadow} />

        <section className="lsec" id="planets">
          <h2>Planets in {name}</h2>
          <p className="lede">How each planet acts when it sits in {name}. Open one to read it.</p>
          {PLANET_KEYS.map(planet => {
            const text = teasers[planet]
            if (!text) return null
            return (
              <Fold key={planet} title={`${PLANET_LABELS[planet]} in ${name}`} disc={{ color: DISC[planet] ?? DISC.RISING, icon: BODY_ICON[planet] }}>
                <p>{text}</p>
                <Link className="go" href={`/interpretations/${planet.toLowerCase().replace('_', '-')}-in-${sign}`}>Full entry: {PLANET_LABELS[planet]} in {name}</Link>
              </Fold>
            )
          })}
        </section>

        <People id="famous" title={`Famous ${name} Suns`} people={people} more={{ href: `/celebrity-birth-charts/sign/${sign}`, label: `All ${name} charts` }} />

        <section className="lsec" id="compatibility">
          <div className="bandhead"><h2>{name} compatibility</h2><Link className="more" href={`/compatibility/${sign}`}>Ranked guide</Link></div>
          <TileGrid items={SIGN_LIST.map(p => ({ href: `/compatibility/${getPairSlug(name, p)}`, label: p, sub: SIGNS[p]?.element, dot: GROUP_COLOR[SIGNS[p]?.element ?? 'Fire'] }))} />
        </section>

        {books.length > 0 ? (
          <section className="lsec" id="books">
            <h2>Books for {name}</h2>
            <div className="books">
              {books.map(book => (
                <a key={book.amazonUrl} className="bk" href={book.amazonUrl} target="_blank" rel="noopener noreferrer nofollow">
                  {bookCoverUrl(book.amazonUrl) ? <img src={bookCoverUrl(book.amazonUrl)!} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} /> : null}
                  <span><b>{book.title}</b><small>by {book.author}</small><span className="bl">{book.blurb}</span></span>
                </a>
              ))}
            </div>
            <p className="disclose">As an Amazon Associate, Birth Chart Library earns from qualifying purchases.</p>
          </section>
        ) : null}

        <NextLinks title="From the blog" links={articles.map(a => ({ href: `/blog/${a.slug}`, title: a.title.replace(' — ', ': ') }))} />

        <NextLinks links={[
          { href: `/compatibility/${sign}`, title: `${name} compatibility`, sub: `How ${name} gets along with every sign.` },
          { href: `/rising-signs/${sign}`, title: `${name} rising`, sub: `${name} on the horizon: the first impression, not the Sun.` },
          { href: `/interpretations/moon-in-${sign}`, title: `Moon in ${name}`, sub: `${name} as a Moon sign: needs, moods, habits.` },
          { href: '/birth-chart?ref=sign-page', title: 'Your free birth chart', sub: 'Your Sun sign is where your chart starts, not where it ends.' },
          { href: `/astrology-planets/${ruler.toLowerCase()}`, title: ruler, sub: `The planet that rules ${name}.` },
          { href: '/celebrity-match', title: 'Celebrity match', sub: 'Famous people whose charts look like yours.' },
        ]} />

        <PrevNext prev={{ href: `/zodiac-signs/${prevSign.toLowerCase()}`, label: prevSign }} next={{ href: `/zodiac-signs/${nextSign.toLowerCase()}`, label: nextSign }} />
      </div></main>
    </>
  )
}
