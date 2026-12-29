import Head from 'next/head'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import { ASPECTS, ASPECT_ORDER, natureAspect } from '@/lib/interpretations/aspects'
import { aspectTexts, type AspectText } from '@/lib/content/aspects'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import type { IconName } from '@/lib/icons/paths'
import { Fold, LearnHero, NextLinks, PrevNext, Prose, RealCharts } from '@/components/redesign/Learn'
import AspectWheel from '@/components/redesign/AspectWheel'
import { wheelPeople } from '@/lib/content/aspect-people'
import { groupOf, lineOf } from '@/lib/aspect-lines'
import { Disc } from '@/components/redesign/Disc'
import type { WheelPeople } from '@/lib/aspect-wheel'
import { ogTopic } from '@/lib/share/og-url'

interface AspectPageProps {
  slug: string
  // The page's reading texts, from the database (phase 2 step 4, family 3); fixed facts stay in ASPECTS.
  text: AspectText
  wheel: WheelPeople
  prevSlug: string | null
  prevName: string | null
  nextSlug: string | null
  nextName: string | null
}

// The pair each worked example is about, drawn above it: the words that find the paragraph, then the two planets.
type Example = { at: string; pair: [string, string] }
const EXAMPLES: Record<string, { means?: Example; chart?: Example; work?: Example }> = {
  conjunction: { means: { at: 'Mercury beside Mars', pair: ['Mercury', 'Mars'] }, chart: { at: 'Venus with Jupiter', pair: ['Venus', 'Jupiter'] } },
  sextile: { chart: { at: 'Mercury with Mars', pair: ['Mercury', 'Mars'] } },
  square: { chart: { at: 'Mercury wants to say it', pair: ['Mercury', 'Saturn'] }, work: { at: 'Take the Moon and Mars', pair: ['Moon', 'Mars'] } },
  trine: { chart: { at: 'Moon trine Venus', pair: ['Moon', 'Venus'] } },
  opposition: { chart: { at: 'Moon opposite Uranus', pair: ['Moon', 'Uranus'] }, work: { at: 'Take Venus and Saturn', pair: ['Venus', 'Saturn'] } },
}
const discOf = (planet: string) => ({ color: DISC[planet.toUpperCase()], icon: planet.toLowerCase() as IconName })
const markOf = (slug: string, e?: Example) => e && {
  at: e.at,
  node: <div className={`pairline k-${groupOf(slug).kind}`} aria-hidden="true"><Disc disc={discOf(e.pair[0])} size={40} /><i /><Disc disc={discOf(e.pair[1])} size={40} /><b>{e.pair[0]} and {e.pair[1]}</b></div>,
}

// The opposition's paragraph on opposite signs, with the six pairs above it in the order the text takes them.
const signDisc = (s: string) => ({ color: GROUP_COLOR[ELEMENT_OF[s]], icon: s.toLowerCase() as IconName })
const OPPOSITE_SIGNS = {
  at: 'For Aries and Libra',
  node: <div className="signpairs" aria-hidden="true">{SIGN_NAMES.slice(0, 6).map((s, i) => <span key={s}><Disc disc={signDisc(s)} size={36} /><i /><Disc disc={signDisc(SIGN_NAMES[i + 6])} size={36} /></span>)}</div>,
}

// The same aspect between two people's charts (searched for, and not covered by the texts above it). Page copy, not a reading.
const BETWEEN: Record<string, { text: string; link: string }> = {
  sextile: {
    text: `Between two charts, a sextile means one person's planet is about 60 degrees from the other person's. It's an easy friendliness. When one person's Venus is sextile the other's Mars, there's interest, and nobody feels chased.\n\nIt's rarely what sweeps anyone off their feet. It's more likely the reason they're still talking when the restaurant wants to close.`,
    link: 'Look for sextiles between two charts',
  },
  conjunction: {
    text: `Between two charts, a conjunction means one person's planet sits in the same spot as the other person's, and both people tend to notice. With the Moon of one on the Sun of the other, they may be comfortable together before they've worked out why. Saturn on Venus is more serious. There's loyalty in it, and sometimes a feeling of having to measure up.\n\nA conjunction is one of the strongest links two charts can have. As in a single chart, the planets decide whether it's an easy one.`,
    link: 'Find the conjunctions between two charts',
  },
  trine: {
    text: `Between two charts, a trine is the part nobody has to discuss. With Moon trine Moon, two people get upset in ways the other one understands, and that saves a lot of explaining. An old favorite for couples is the Sun of one person in trine with the Moon of the other.\n\nIt can be so easy that they forget to mention it's going well.`,
    link: 'See the trines between two charts',
  },
  square: {
    text: `Between two charts, a square means one person's planet is about 90 degrees from the other person's. It's where they get on each other's nerves, and often where the sparks are, too. With one person's Venus square the other's Mars, the attraction and the arguing can be hard to tell apart.\n\nA square or two doesn't mean that they're wrong for each other. It means there's something the two of them will keep having to work out. They're not likely to be bored.`,
    link: 'Look for squares between two charts',
  },
  opposition: {
    text: `Between two charts, an opposition means one person's planet is straight across from the other person's. It often feels like a pull, because each has something the other is short of. Venus opposite Mars is an old sign of strong attraction.\n\nWhat drew them together can also be what they argue about later. One of them loves how calm the other is, right up until there's a plane to catch.`,
    link: 'Find the oppositions between two charts',
  },
}

export const getStaticPaths: GetStaticPaths = async () => {
  return {
    paths: ASPECT_ORDER.map(slug => ({ params: { aspect: slug } })),
    fallback: false,
  }
}

export const getStaticProps: GetStaticProps<AspectPageProps> = async (context) => {
  const slug = context.params?.aspect as string
  const info = ASPECTS[slug]
  if (!info) return { notFound: true }

  const idx = ASPECT_ORDER.indexOf(slug as typeof ASPECT_ORDER[number])
  const prev = idx > 0 ? ASPECT_ORDER[idx - 1] : null
  const next = idx < ASPECT_ORDER.length - 1 ? ASPECT_ORDER[idx + 1] : null

  const byType = (await aspectTexts()).byType
  return {
    props: {
      slug,
      text: byType[slug],
      wheel: await wheelPeople(),
      prevSlug: prev ?? null,
      prevName: prev ? ASPECTS[prev].name : null,
      nextSlug: next ?? null,
      nextName: next ? ASPECTS[next].name : null,
    },
    revalidate: 604800,
  }
}

export default function AspectDetailPage({ slug, text, wheel, prevSlug, prevName, nextSlug, nextName }: AspectPageProps) {
  const facts = ASPECTS[slug]
  if (!facts) return null
  const info = { ...facts, ...text }

  // Bing 12/2: these pages rank ~6 but few click; searches ask "what is a conjunction in
  // astrology", so the title asks it and the description opens with the answer.
  const an = /^[AEIOU]/.test(info.name) ? 'an' : 'a'
  const title = `What Is ${an} ${info.name} in Astrology? Meaning in Your Birth Chart | Birth Chart Library`
  const angle = info.degree === 0 ? `at the same degree, within ${info.orb}°` : `${info.degree}° apart, within ${info.orb}°`
  const description = `${an[0].toUpperCase() + an.slice(1)} ${info.name.toLowerCase()} is two planets ${angle}: ${natureAspect(info.nature)}, known for ${info.keywords.slice(0, 2).join(' and ')}. What it means in your chart, pair by pair.`

  const descParagraphs = info.description.split('\n\n').filter(p => p.trim())
  const aspectFaqs = [
    {
      question: `What does ${an} ${info.name.toLowerCase()} mean in astrology?`,
      answer: descParagraphs[0]?.trim() ?? description,
    },
    {
      question: `Is ${an} ${info.name.toLowerCase()} good or bad in a birth chart?`,
      answer: `${an === 'an' ? 'An' : 'A'} ${info.name.toLowerCase()} is considered ${natureAspect(info.nature)}. ${info.inYourChart.split('\n\n')[0].trim()}`,
    },
  ]

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        {/* Share image (design review #22, 12/10). v: raise it when the picture changes, so apps fetch the new one. */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" key="og:image" content={`${ogTopic(`aspect/${slug}`)}&v=2`} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Aspects', url: 'https://birthchartlibrary.com/astrology-aspects' },
        { name: info.name, url: `https://birthchartlibrary.com/astrology-aspects/${slug}` },
      ])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(aspectFaqs)) }} />
      <main className="rdp"><div className="lrn aspage">
        <LearnHero crumbs={[{ label: 'Aspects', href: '/astrology-aspects' }, { label: info.name }]} disc={{ color: DISC.RISING, icon: slug as IconName }} kicker="Astrology aspect" title={info.name}>
          <p>{lineOf(slug)}</p>
        </LearnHero>

        <AspectWheel key={slug} start={slug} data={wheel} />

        <Prose title={`What ${an} ${info.name.toLowerCase()} means`} text={info.description} mark={slug === 'opposition' ? OPPOSITE_SIGNS : markOf(slug, EXAMPLES[slug]?.means)} />
        <RealCharts path={`/astrology-aspects/${slug}`} />
        <Prose title="In your chart" text={info.inYourChart} mark={markOf(slug, EXAMPLES[slug]?.chart)} />
        <Prose title="Working with it" text={info.workingWithIt} mark={markOf(slug, EXAMPLES[slug]?.work)} />
        {BETWEEN[slug] ? (
          <Prose title="Between two people" text={BETWEEN[slug].text}>
            <p className="askline"><Link href={`/calculators/synastry?ref=${slug}-between`}>{BETWEEN[slug].link}</Link></p>
          </Prose>
        ) : null}

        <section className="lsec">
          <h2>Planet pairs</h2>
          <p className="lede">How the {info.name.toLowerCase()} plays out between particular planets. Open one to read it.</p>
          <div className="pairfolds">{info.pairs.map(pair => (
            <Fold key={pair.planets} disc={pair.planets.split('\u2013').map(discOf)} title={pair.planets.replace('\u2013', ' and ')}>
              {pair.interpretation.split(/\n\s*\n/).map((t, i) => <p key={i}>{t.trim()}</p>)}
            </Fold>
          ))}</div>
        </section>

        <NextLinks links={[
          { href: '/birth-chart?ref=aspect-page', title: 'Your free birth chart', sub: `See every ${info.name.toLowerCase()} in your own chart.` },
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'The aspects between one chart and another.' },
          { href: '/astrology-planets', title: 'The planets', sub: 'What each planet brings to an aspect.' },
          { href: '/astrology-interpretations', title: 'Interpretation library', sub: 'Every planet in every sign and house.' },
        ]} />

        <PrevNext prev={prevSlug && prevName ? { href: `/astrology-aspects/${prevSlug}`, label: prevName } : null} next={nextSlug && nextName ? { href: `/astrology-aspects/${nextSlug}`, label: nextName } : null} />
      </div></main>
    </>
  )
}
