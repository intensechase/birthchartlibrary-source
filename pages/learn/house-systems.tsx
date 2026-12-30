import Head from 'next/head'
import Link from 'next/link'
import { LessonPage } from '@/components/redesign/Learn'
import HouseSystems from '@/components/redesign/HouseSystems'
import { StillTiles } from '@/components/redesign/StillChart'
import { flatChart, smallWheel, type SystemId } from '@/lib/house-systems'

// Small pictures in the text (owner 12/30). No words of the lesson change.
const Wheel = ({ id }: { id: SystemId }) => <span className="hswheel" dangerouslySetInnerHTML={{ __html: smallWheel(id) }} />

// Learning path lesson (owner OK 2026-12-06): why sites show different houses.
const TITLE = 'House Systems Explained: Placidus, Whole Sign and Why Your Houses Differ'
const DESC = 'Why one site puts your Venus in the 5th house and another in the 6th: the main house systems, where they came from, and which one Birth Chart Library uses.'

export default function HouseSystemsLesson() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/house-systems" />
      </Head>
      <LessonPage title="House systems" lead={<p>Your signs are the same on every site that uses the tropical zodiac. Your houses may not be. Astrologers have argued for two thousand years about how to cut the sky into twelve pieces, and the answer you get depends on whose knife.</p>}
        picture={<HouseSystems />}
        links={[
          { href: '/astrology-houses', title: 'The twelve houses', sub: 'What each house covers' },
          { href: '/blog/intercepted-signs-in-birth-chart', title: 'Intercepted signs', sub: 'A side effect of Placidus' },
          { href: '/method', title: 'How charts are made', sub: 'Our settings, in full' },
        ]}>
        <h2>What changes and what doesn’t</h2>
        <p>A planet’s sign comes from where it is along the zodiac. Every system agrees on that, so Mars in Leo is Mars in Leo everywhere. The Ascendant and Midheaven degrees don’t change either; they are fixed by the time and place (see <Link href="/learn/angles">the four angles</Link>).</p>
        <figure className="hsflat">
          <div dangerouslySetInnerHTML={{ __html: flatChart('JUPITER') }} />
          <figcaption>Part of Frida Kahlo’s chart, laid out flat. Follow Jupiter down: it’s in the 11th house in Placidus and Equal, and in the 12th in Whole Sign.</figcaption>
        </figure>
        <p>What changes is where each house begins and ends. A planet a few degrees from a house line can land in one house in one system and the next house in another. That is usually the whole mystery when two sites disagree.</p>

        <h2>The main systems</h2>
        <ul className="hslist">
          <li><Wheel id="W" /><strong>Whole Sign.</strong> The oldest, used by Hellenistic astrologers. The rising sign is the whole 1st house, the next sign is the whole 2nd, and so on. Simple, and every house is exactly one sign.</li>
          <li><Wheel id="E" /><strong>Equal.</strong> Twelve houses of 30 degrees each, counted from the exact degree of the Ascendant.</li>
          <li><strong>Regiomontanus.</strong> Named for the 15th century astronomer. It divides the sky by space rather than by time, and it is the system William Lilly used in <em>Christian Astrology</em> (1647).</li>
          <li><Wheel id="P" /><strong>Placidus.</strong> Named for Placidus de Titis, a 17th century Italian monk and mathematician. It divides the time each degree takes to travel from the horizon to the meridian into thirds. Published tables made it the standard in English language astrology from the 19th century on, and most chart software still opens with it.</li>
          <li><strong>Koch, Porphyry, Campanus</strong> and others: more ways of dividing the same quarters, each with its own followers.</li>
        </ul>
        <p>In Placidus, Regiomontanus, Koch and the other quadrant systems, the Ascendant starts the 1st house and the Midheaven starts the 10th. In Whole Sign and Equal houses the Midheaven floats, and can land in the 9th, 10th or 11th house.</p>

        <p className="hscap">Frida Kahlo’s Midheaven in three systems</p>
        <StillTiles cells={[['Placidus', 'Starts the 10th'], ['Equal', 'In the 9th'], ['Whole Sign', 'In the 10th']]} />

        <h2>What this site uses</h2>
        <p>Birth Chart Library uses <strong>Placidus</strong>, so our houses match what most readers see on other sites and in most software. Placidus breaks down near the poles: above about 66 degrees latitude some degrees of the zodiac never rise, and the math has no answer. Charts born that far north or south use Whole Sign houses instead. The <Link href="/method">method page</Link> lists every setting.</p>
        <p>Quadrant systems like Placidus produce houses of uneven size, and far from the equator the difference can be large. A house can swallow a whole sign without starting in it. That is an <Link href="/blog/intercepted-signs-in-birth-chart">intercepted sign</Link>, and it only happens in quadrant systems.</p>

        <h2>When your planet is on the line</h2>
        <p className="hscap">Frida Kahlo’s Venus is right on a line. One minute changes its house.</p>
        <div className="hspair"><StillTiles cells={[['Born at 8:30 a.m.', '11th house', 'Venus'], ['Born at 8:31 a.m.', '10th house', 'Venus']]} /></div>
        <p>If a planet sits within a few degrees of a house line, read it with both houses in mind. Many astrologers treat a planet just before a cusp as already working in the next house. That isn’t a flaw in your chart. It is a planet sitting on a border, and borders are where two topics meet.</p>
        <p>Not sure of your birth time? Then the house question is bigger than the system. A few minutes moves every house line, and without a time there are no houses at all.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
