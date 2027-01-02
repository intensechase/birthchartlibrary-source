import Link from 'next/link'
import Head from 'next/head'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import HouseDay from '@/components/redesign/HouseDay'
import HousePlan from '@/components/redesign/HousePlan'
import { ChartDefs } from '@/components/redesign/StillChart'
import { FRIDA, miniChart, type Lit } from '@/lib/read-chart'
import { ordinal, houseDisc } from '@/lib/redesign/astro'
import { HOUSES_INTRO, HOUSES_HOW, HOUSE_ENTRIES } from '@/lib/redesign/houses-hub'
import { CardLink } from '@/components/redesign/cards'

// Small stills beside two of the points in "How houses work" (owner 12/30). No words of the text change.
const STILLS: Record<string, { lit: Lit; cap: string }> = {
  'Not every house gets a planet.': { lit: { house: [5, 8, 10, 11, 12], cap: '' }, cap: 'Frida Kahlo\u2019s ten planets are in five houses. The other seven are empty.' },
  'Four of them are corners.': { lit: { house: [1, 4, 7, 10], cap: '' }, cap: 'Houses 1, 4, 7, and 10 in Frida Kahlo\u2019s chart.' },
}

export default function AstrologyHousesPage() {
  return (
    <>
      <Head>
        <title>The Twelve Houses in Astrology: What Each House Means</title>
        <meta name="description" content="The houses depend on the time you were born, down to the minutes. What each of the twelve houses covers, from the old books to a famous chart for every one." />
      </Head>
      {/* Owner 12/1: reworked from 12 keyword tiles (docs/2026-12-01-HOUSES-HUB-PLAN.md). Copy in lib/redesign/houses-hub.ts. */}
      <main className="rdp"><div className="lrn aspage">
        <LearnHero crumbs={[{ label: 'Learn', href: '/start#path' }, { label: 'The houses' }]} title="The houses" />
        <HouseDay />
        <ChartDefs chart={FRIDA} />

        <section className="lsec">
          <h2>Why the hour matters</h2>
          {HOUSES_INTRO.map((t, i) => <p key={i}>{t}</p>)}
        </section>

        <section className="lsec">
          <h2>How houses work</h2>
          <ul className="hhow">
            {HOUSES_HOW.map(h => {
              const pic = STILLS[h.lead]
              return (
                <li key={h.lead}>
                  {pic ? <figure className="hstill"><span dangerouslySetInnerHTML={{ __html: miniChart(FRIDA, pic.lit) }} /><figcaption>{pic.cap}</figcaption></figure> : null}
                  <b>{h.lead}</b> {h.text}
                </li>
              )
            })}
          </ul>
          <p className="hnote"><CardLink card="birth-time" className="tlink">Why a chart without a birth time has no houses</CardLink></p>
        </section>

        <div className="invite top">
          <div>
            <h2>See your own houses</h2>
            <p>Make your chart to see which house each of your planets landed in, or compare yours with someone else’s.</p>
          </div>
          <div className="invite-acts">
            <Link href="/birth-chart?ref=houses-index" className="btn">Make my chart</Link>
            <Link href="/calculators/synastry" className="tlink">Compare two charts</Link>
          </div>
        </div>

        <section className="lsec">
          <h2>The twelve houses</h2>
          <HousePlan />
          <ol className="hlist">
            {HOUSE_ENTRIES.map(h => (
              <li key={h.num} id={`house-${h.num}`}>
                <Link href={`/astrology-houses/${h.num}`} className="hhead">
                  <Disc disc={houseDisc(h.num)} size={44} />
                  <span><b>{ordinal(h.num)} house</b><small>{h.keys}</small></span>
                </Link>
                <p>{h.line} <span className="hold">{h.lilly}</span></p>
                <Link href={`/celebrity-birth-charts/${h.example.slug}`} className="hex">
                  <img src={`/api/img/${h.example.slug}`} alt="" width={40} height={40} loading="lazy" />
                  <span>{h.example.text}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <LessonNav />
        <NextLinks links={[
          { href: '/zodiac-signs', title: 'The signs', sub: 'The sign on each house sets its tone.' },
          { href: '/astrology-planets', title: 'The planets', sub: 'What each planet brings to a house.' },
          { href: '/astrology-aspects', title: 'The aspects', sub: 'How planets talk to each other.' },
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'Whose planets land in whose houses.' },
        ]} />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
