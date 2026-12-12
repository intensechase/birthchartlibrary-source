import Link from 'next/link'
import Head from 'next/head'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import { BODY_ICON, DISC } from '@/lib/redesign/astro'
import { PLANETS_INTRO, PLANETS_HOW, PLANET_ENTRIES } from '@/lib/redesign/planets-hub'

export default function AstrologyPlanetsPage() {
  return (
    <>
      <Head>
        <title>The Planets in Astrology: What Each Planet Means in a Birth Chart</title>
        <meta name="description" content="A chart is a sentence: the planet is who, the sign is how, the house is where. What each planet stands for, from the Sun to Chiron, with a famous chart for every one." />
      </Head>
      <main className="rdp"><div className="lrn">
        {/* Owner 12/1: reworked from 12 tiles (docs/2026-12-01-HOUSES-HUB-PLAN.md, "Widened"). Copy in lib/redesign/planets-hub.ts. */}
        <LearnHero kicker="Learn" title="The planets">
          {PLANETS_INTRO.map((t, i) => <p key={i}>{t}</p>)}
        </LearnHero>

        {/* The main idea as a picture: one placement split into who, how and where. */}
        <section className="lsec">
          <h2>Read a placement like a sentence</h2>
          <div className="psent" aria-label="Mars in Virgo in the 6th house: the drive, careful and exact, at work">
            <Link href="/astrology-planets/mars"><small>Who</small><b>Mars</b><span>the drive</span></Link>
            <Link href="/zodiac-signs/virgo"><small>How</small><b>in Virgo</b><span>careful and exact</span></Link>
            <Link href="/astrology-houses/6"><small>Where</small><b>in the 6th house</b><span>at work</span></Link>
          </div>
        </section>

        <section className="lsec">
          <h2>How planets work</h2>
          <ul className="hhow">
            {PLANETS_HOW.map(h => <li key={h.lead}><b>{h.lead}</b> {h.text}</li>)}
          </ul>
        </section>

        <div className="invite top">
          <div>
            <h2>Read your own sentences</h2>
            <p>Make your chart to see every planet in yours, with its sign and house.</p>
          </div>
          <div className="invite-acts">
            <Link href="/birth-chart?ref=planets-index" className="btn">Make my chart</Link>
            <Link href="/calculators/synastry" className="tlink">Compare two charts</Link>
          </div>
        </div>

        <section className="lsec">
          <h2>The planets, one by one</h2>
          <ol className="hlist">
            {PLANET_ENTRIES.map(p => (
              <li key={p.key}>
                <Link href={`/astrology-planets/${p.key.toLowerCase()}`} className="hhead">
                  <Disc disc={{ color: DISC[p.key] ?? DISC.RISING, icon: BODY_ICON[p.key] }} size={44} iconSize={24} />
                  <span><b>{p.name}</b><small>{p.keys}</small></span>
                </Link>
                <p>{p.line} <span className="hold">{p.note}</span></p>
                <Link href={`/celebrity-birth-charts/${p.example.slug}`} className="hex">
                  <img src={`/api/img/${p.example.slug}`} alt="" width={40} height={40} loading="lazy" />
                  <span>{p.example.text}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <NextLinks links={[
          { href: '/zodiac-signs', title: 'The signs', sub: 'How each sign colors a planet.' },
          { href: '/astrology-houses', title: 'The houses', sub: 'Where in life each planet plays out.' },
          { href: '/astrology-aspects', title: 'The aspects', sub: 'How planets talk to each other.' },
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'Your planets in someone else’s houses.' },
        ]} />
        <LessonNav />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
