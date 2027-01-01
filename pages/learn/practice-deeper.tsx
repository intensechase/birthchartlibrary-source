import Head from 'next/head'
import Link from 'next/link'
import { LessonPage } from '@/components/redesign/Learn'
import PracticeDeeperChart from '@/components/redesign/PracticeDeeperChart'
import { Glyph } from '@/components/redesign/SkyParts'
import { StillTiles } from '@/components/redesign/StillChart'
import { CROWDS, STANDING } from '@/lib/practice-deeper'
import { DISC } from '@/lib/redesign/astro'
import { nameOf } from '@/lib/timing-sky'

// Practice for Level 3 (learning path, 2026-12-07; the questions moved into the picture 1/1/2027).
// Madonna's positions are the site's own chart data (AA), checked by scripts/check-practice-deeper.ts.
const TITLE = 'Astrology Practice: Dignity, Retrogrades and Stelliums on a Real Chart'
const DESC = 'Seven practice questions on one real birth chart: judge how strong each planet is, compare the retrogrades, find the stelliums, and name the dominant planet.'

const M = '/celebrity-birth-charts/madonna'
const Disc = ({ id }: { id: string }) => <span className="hcoin" style={{ background: DISC[id] }} aria-hidden="true"><svg viewBox="0 0 24 24"><Glyph id={id} x={12} y={12} s={24} color="#12162E" /></svg></span>

export default function PracticeDeeper() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/practice-deeper" />
      </Head>
      <LessonPage title="Practice: going deeper" lead={<p>Seven questions about one chart, and it&rsquo;s Madonna&rsquo;s.</p>}
        picture={<PracticeDeeperChart />}
        links={[
          { href: '/blog/planetary-dignity-rulership-exaltation', title: 'Rulers and dignity', sub: 'Every planet\u2019s strong and weak signs' },
          { href: '/blog/retrograde-planet-in-birth-chart', title: 'Retrograde planets', sub: 'How common each one is' },
          { href: '/blog/stellium-meaning-astrology', title: 'Stelliums', sub: 'Crowds in one sign or house' },
        ]}>
        <h2>Most planets come up blank</h2>
        <p><Link href={M}>Madonna</Link> was born August 16, 1958, at 7:05 in the morning in Bay City, Michigan. Her birth time is rated AA, the best there is. This is how her seven traditional planets stand.</p>
        <dl className="chrows pdrows">{STANDING.map(([id, sign, standing]) => <div key={id} className={standing === 'Blank' ? 'no' : undefined}><dt><Disc id={id} />{nameOf(id)} in {sign}</dt><dd>{standing}</dd></div>)}</dl>
        <p>Blank means the sign doesn&rsquo;t make a planet stronger or weaker. She has four of those, which is about average, so don&rsquo;t worry if most of yours are blank too. Uranus, Neptune, and Pluto aren&rsquo;t on the list because they were discovered after these rules were written.</p>

        <h2>A full 12th house on a famous person</h2>
        <p>The 12th is the house of rest and time alone. It&rsquo;s an odd place to find four planets on someone known for being looked at. One common reading is that a lot of the real work happens out of sight, and the public sees the finished show.</p>
        <p>The count depends on the <Link href="/learn/house-systems">house system</Link>, though. The quiz uses Placidus, the one our charts open with. In Whole Sign, each sign is one house, so her Leo and Virgo groups become her 12th and 1st.</p>
        <figure className="pdcrowd"><figcaption>Her fullest houses, counted both ways</figcaption>
          <ul>{CROWDS.map(([system, house, ids]) => <li key={system + house}><p><b>{house === 1 ? '1st' : '12th'} house</b><small>{system}</small></p><span>{ids.map(id => <Disc key={id} id={id} />)}</span><small>{ids.map(nameOf).join(', ')}</small></li>)}</ul>
        </figure>

        <h2>What it adds up to</h2>
        <p>Put the answers together and you have the start of a reading. Mercury leads, 11 points to the Sun&rsquo;s 5 by the count in <Link href="/blog/finding-your-dominant-planet">the dominant planet lesson</Link>, so begin there.</p>
        <StillTiles cells={[['Who', 'Mercury'], ['How', 'Virgo'], ['Where', '12th house']]} />
        <p>Mercury is how a person thinks and talks. In Virgo it&rsquo;s careful and exact. Hers is retrograde too, which is read as a mind that circles back, rethinks, and edits. In the 12th, a lot of that happens alone.</p>
        <StillTiles cells={[['Who', 'Sun'], ['How', 'Leo'], ['Where', '12th house']]} />
        <p>Then add the Sun, the runner-up. At home in Leo, it&rsquo;s read as warm, proud, and glad to be seen. So one side of her chart checks the work, and the other wants an audience.</p>

        <h2>Now try your own</h2>
        <p>Open <Link href="/birth-chart">your birth chart</Link> and go in the same order.</p>
        <ol className="pdsteps">
          <li><b>Look for a planet at home.</b> What it stands for tends to come easily to you.</li>
          <li><b>Find the R&rsquo;s.</b> One on Mercury, Venus, or Mars says more about you than one on a slow planet.</li>
          <li><b>Count planets by sign, then by house.</b> Three or more in one place means that sign or that part of life gets extra attention.</li>
          <li><b>Find the planet that rules your rising sign.</b> It&rsquo;s a good place to start reading.</li>
        </ol>
        <p>No birth time? You can still do the first two, and count by sign.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
