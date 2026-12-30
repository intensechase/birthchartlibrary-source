import { type ReactNode } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import PlanetRing from '@/components/redesign/PlanetRing'
import { yearOfSigns } from '@/lib/planet-ring'
import { BODY_ICON, DISC, GROUP_COLOR, houseDisc, signIcon } from '@/lib/redesign/astro'
import { PLANETS_INTRO, PLANETS_HOW, PLANET_ENTRIES } from '@/lib/redesign/planets-hub'

// Pictures inside "How planets work" (owner 12/30). No words change: `at` is where the text is cut, and the picture goes in the break.
const coins = (ids: string[]) => <span className="minis">{ids.map(id => <Disc key={id} disc={{ color: DISC[id], icon: BODY_ICON[id] }} size={28} iconSize={17} />)}</span>
const PICTURES: Record<string, { at?: string; node: ReactNode }> = {
  'The fast ones are yours.': { at: 'The Sun, Moon, Mercury', node: (
    <figure className="plyear">
      <figcaption>One year, starting the day Frida Kahlo was born. Each bright box is a sign the planet was in.</figcaption>
      <div dangerouslySetInnerHTML={{ __html: yearOfSigns() }} />
    </figure>
  ) },
  'Seven old, three new.': { node: (
    <div className="plfound">
      <div><small>Seen by eye</small>{coins(['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN'])}</div>
      <div><small>Found by telescope</small>{coins(['URANUS', 'NEPTUNE', 'PLUTO'])}</div>
    </div>
  ) },
}

export default function AstrologyPlanetsPage() {
  return (
    <>
      <Head>
        <title>The Planets in Astrology: What Each Planet Means in a Birth Chart</title>
        <meta name="description" content="A chart is a sentence: the planet is who, the sign is how, the house is where. What each planet stands for, from the Sun to Chiron, with a famous chart for every one." />
      </Head>
      <main className="rdp"><div className="lrn aspage">
        {/* Owner 12/1: reworked from 12 tiles (docs/2026-12-01-HOUSES-HUB-PLAN.md, "Widened"). Copy in lib/redesign/planets-hub.ts. */}
        <LearnHero crumbs={[{ label: 'Learn', href: '/start#path' }, { label: 'The planets' }]} title="The planets" />
        <PlanetRing />

        {/* The main idea as a picture: one placement split into who, how and where. */}
        <section className="lsec">
          <h2>Read a placement like a sentence</h2>
          {PLANETS_INTRO.map((t, i) => <p key={i}>{t}</p>)}
          <div className="psent" aria-label="Mars in Virgo in the 6th house: the drive, careful and exact, at work">
            <Link href="/astrology-planets/mars"><Disc disc={{ color: DISC.MARS, icon: BODY_ICON.MARS }} size={36} iconSize={21} /><small>Who</small><b>Mars</b><span>the drive</span></Link>
            <Link href="/zodiac-signs/virgo"><Disc disc={{ color: GROUP_COLOR.Earth, icon: signIcon('Virgo') }} size={36} iconSize={21} /><small>How</small><b>in Virgo</b><span>careful and exact</span></Link>
            <Link href="/astrology-houses/6"><Disc disc={houseDisc(6)} size={36} /><small>Where</small><b>in the 6th house</b><span>at work</span></Link>
          </div>
        </section>

        <section className="lsec">
          <h2>How planets work</h2>
          <ul className="hhow">
            {PLANETS_HOW.map(h => {
              const pic = PICTURES[h.lead], cut = pic?.at ? h.text.indexOf(pic.at) : -1
              return cut > 0
                ? <li key={h.lead}><b>{h.lead}</b> {h.text.slice(0, cut)}<div className="plsplit">{pic.node}<p>{h.text.slice(cut)}</p></div></li>
                : <li key={h.lead}>{pic?.node}<b>{h.lead}</b> {h.text}</li>
            })}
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

        <LessonNav />
        <NextLinks links={[
          { href: '/zodiac-signs', title: 'The signs', sub: 'How each sign colors a planet.' },
          { href: '/astrology-houses', title: 'The houses', sub: 'Where in life each planet plays out.' },
          { href: '/astrology-aspects', title: 'The aspects', sub: 'How planets talk to each other.' },
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'Your planets in someone else’s houses.' },
        ]} />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
