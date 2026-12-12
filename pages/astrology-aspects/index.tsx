import Link from 'next/link'
import Head from 'next/head'
import { ASPECTS, ASPECT_ORDER } from '@/lib/interpretations/aspects'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { DISC } from '@/lib/redesign/astro'
import type { IconName } from '@/lib/icons/paths'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, Prose, LessonNav } from '@/components/redesign/Learn'

// Redesign copy (same text as the legacy page, hyphens reworded).
const ASPECT_GUIDE = `When you look at a birth chart, the lines drawn between planets are aspects. Each line shows that two planets are in a geometric relationship ... they are communicating, for better or worse. The nature of that communication depends on the angle between them.

Astrologers read the harmonious aspects (trines and sextiles) as flow and cooperation: the planets involved work together, and the areas of life they govern come with some ease.

They read the challenging aspects (squares and oppositions) as tension and friction: the planets involved pull against each other, and the push to settle that is where much of the effort in a life goes.

The conjunction is neither harmonious nor challenging by default ... it merges two planetary energies into one, and the result depends entirely on which planets are involved.

A balanced chart usually has a mix of all aspect types. Astrologers read all harmonious aspects as comfort without much push, and all challenging aspects as push without much rest.`

const ORB_GUIDE = `Aspects are rarely exact to the degree. An orb is the margin allowed when deciding whether an aspect counts. A trine is technically 120\u00b0, but two planets 117\u00b0 apart still form a trine if the orb allows 3\u00b0 either way. Astrologers weight a tight orb, close to exact, more than a wide one. Orbs vary by tradition and by tool. The table below lists the birth chart orbs this site uses; any major aspect to the Sun or Moon gets 10\u00b0 (sextiles stay at 4\u00b0). The compatibility calculator uses tighter orbs, 6\u00b0 for squares and trines.`

export default function AstrologyAspectsPage() {
  return (
    <>
      <Head>
        <title>Astrology Aspects: Conjunctions, Squares, Trines & More</title>
        <meta name="description" content="The five major astrology aspects: conjunction, sextile, square, trine and opposition. How planets interact in your birth chart and what their angles mean." />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Aspects', url: 'https://birthchartlibrary.com/astrology-aspects' },
      ])) }} />
      <main className="rdp"><div className="lrn">
        <LearnHero kicker="Learn" title="The aspects">
          <p>Aspects are the angles between planets in a chart. They describe how different parts of a person interact: whether they cooperate, clash, or merge into something new.</p>
        </LearnHero>

        <section className="lsec">
          <h2>The five major aspects</h2>
          <ol className="rank">
            {ASPECT_ORDER.map(key => {
              const a = ASPECTS[key]
              return (
                <li key={key}>
                  <Link href={`/astrology-aspects/${a.slug}`}>
                    <Disc disc={{ color: DISC.RISING, icon: a.slug as IconName }} size={40} iconSize={22} />
                    <span className="rt"><b>{a.name}</b><small>{a.degree}&deg;, {a.nature}</small></span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </section>

        <Prose title="How to read them" text={ASPECT_GUIDE} />
        <Prose title="What an orb is" text={ORB_GUIDE} />

        <NextLinks links={[
          { href: '/birth-chart?ref=aspects-index', title: 'Your free birth chart', sub: 'Every aspect in your own chart, explained.' },
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'The aspects between one chart and another.' },
          { href: '/astrology-planets', title: 'The planets', sub: 'What each planet brings to an aspect.' },
          { href: '/astrology-interpretations', title: 'Interpretation library', sub: 'Every planet in every sign and house.' },
        ]} />
        <LessonNav />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
