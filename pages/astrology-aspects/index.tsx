import Link from 'next/link'
import Head from 'next/head'
import { ASPECTS } from '@/lib/interpretations/aspects'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import AspectSky from '@/components/redesign/AspectSky'
import { LearnHero, NextLinks, Prose, LessonNav } from '@/components/redesign/Learn'

// The orbs come from ASPECTS, so the text can't drift from what the site counts.
const HOW = `No chart is all easy or all hard; most have some of each. Astrologers read a chart full of easy aspects as comfortable, sometimes a little too comfortable. A chart full of hard ones has more push in it, and less rest.\n\nThe planets matter as much as the angle. A square between Venus and Mars is a different story from a square between Mercury and Saturn.`

const ORB_GUIDE = `Two planets are rarely an exact number of degrees apart. The orb is how far off they can be and still count. This site counts a conjunction, square, trine, or opposition within ${ASPECTS.trine.orb}\u00b0, and a sextile within ${ASPECTS.sextile.orb}\u00b0. The Sun and Moon get a little more room, 10\u00b0, except in a sextile.\n\nCloser is stronger: 1\u00b0 from exact says more than 7\u00b0. Other sites and apps may use other limits, so their lists can be a little longer or shorter. When we compare two people\u2019s charts, squares and trines have to be within 6\u00b0.`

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
      <main className="rdp"><div className="lrn aspage">
        <LearnHero kicker="Learn" title="The aspects">
          <p>An aspect is the angle between two planets. The angle tells you how they get along. Choose one to see it.</p>
        </LearnHero>

        <AspectSky />

        <section className="lsec">
          <h2>One you can see in a real chart</h2>
          <p>In <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo’s chart</Link>, the Sun is in Cancer and Mars is straight across from it in Capricorn, almost exactly 180° apart. That’s an opposition, and a very close one.</p>
        </section>
        <Prose title="How to read them" text={HOW} />
        <Prose title="How close is close enough?" text={ORB_GUIDE} />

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
