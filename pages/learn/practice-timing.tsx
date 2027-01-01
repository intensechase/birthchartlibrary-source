import Head from 'next/head'
import Link from 'next/link'
import { LessonPage } from '@/components/redesign/Learn'
import PracticeTimingChart from '@/components/redesign/PracticeTimingChart'
import { Glyph } from '@/components/redesign/SkyParts'
import { StillTiles } from '@/components/redesign/StillChart'
import { LESSON_COUNT } from '@/lib/learn-path'
import { DATES } from '@/lib/practice-timing'
import { DISC } from '@/lib/redesign/astro'

// Practice for Level 4 (learning path, 2026-12-07; the questions moved into the picture 1/1/2027).
// Tom Hanks's positions are the site's own chart data (AA); every date and age is checked by scripts/check-practice-timing.ts.
const TITLE = 'Astrology Practice: Saturn Return and Progressions on a Real Chart'
const DESC = 'Seven practice questions on one real birth chart: time a Saturn return and a Saturn opposition, count out a progressed Sun, then find your own dates.'

const H = '/celebrity-birth-charts/tom-hanks'
const Disc = ({ id }: { id: string }) => <span className="hcoin" style={{ background: DISC[id] }} aria-hidden="true"><svg viewBox="0 0 24 24"><Glyph id={id} x={12} y={12} s={24} color="#12162E" /></svg></span>

export default function PracticeTiming() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/practice-timing" />
      </Head>
      <LessonPage title="Practice: timing" lead={<p>Seven questions about when things come around, using Tom Hanks&rsquo;s chart.</p>}
        picture={<PracticeTimingChart />}
        links={[
          { href: '/calculators/saturn-return', title: 'Saturn return calculator', sub: 'Your own dates, from your birth date' },
          { href: '/blog/saturn-return-explained', title: 'The Saturn return', sub: 'The full cycle' },
          { href: '/blog/progressed-chart-explained', title: 'Progressions', sub: 'A day for a year' },
        ]}>
        <h2>His dates so far</h2>
        <p><Link href={H}>Tom Hanks</Link> was born July 9, 1956, at 11:17 in the morning in Concord, California. These are his big timing dates, in order.</p>
        <dl className="chrows pdrows ptdates">{DATES.map(([id, what, years, age]) => <div key={what}><dt><Disc id={id} /><span>{what}<small>{years}</small></span></dt><dd>Age {age}</dd></div>)}</dl>
        <p>Jupiter goes around in about 12 years, so its returns come more often. We listed only his first.</p>
        <p>His second Saturn return crossed the spot just once, in November 2014. Whether you get one crossing or three depends on where Saturn happens to turn around that year.</p>

        <h2>What his Saturn return is about</h2>
        <p>A date tells you when to look. The birth chart tells you what to look at. So go back to the Saturn he was born with.</p>
        <StillTiles cells={[['Who', 'Saturn'], ['How', 'Scorpio'], ['Where', '3rd house']]} />
        <p>Saturn is what a person takes seriously. In Scorpio, that&rsquo;s trust, and it&rsquo;s slow to be given. The 3rd house is learning and everyday talk, so this is read as someone who thinks before answering and keeps a few things back.</p>
        <p>Astrologers read a Saturn return as a review of that part of life. For this chart, the questions would be who gets trusted, and what&rsquo;s worth saying out loud. The chart can&rsquo;t say what he decided.</p>

        <h2>Now try your own</h2>
        <p>You don&rsquo;t need a birth time for any of these.</p>
        <ol className="pdsteps">
          <li><b>Get your Saturn dates.</b> The <Link href="/calculators/saturn-return">Saturn return calculator</Link> shows every crossing, and whether you get one or three.</li>
          <li><b>Find the age your progressed Sun changes sign.</b> Look up your Sun&rsquo;s degree in <Link href="/birth-chart">your birth chart</Link> and take it away from 30. What&rsquo;s left is about your age when it first moves on. Add 30 for the next time. Here are his numbers:
            <StillTiles cells={[['Cancer Sun', '17\u00bd\u00b0', 'Cancer'], ['Left to go', '12\u00bd\u00b0', ''], ['Reached Leo', 'About 13', 'Leo']]} /></li>
          <li><b>Read the planet before the date.</b> Look at its sign first, and its house if you know your birth time. That&rsquo;s what the date is about.</li>
        </ol>

        <h2>That&rsquo;s the whole path</h2>
        <p>You&rsquo;ve reached the last of the {LESSON_COUNT} lessons. The best practice now is a chart you know something about. Start with yours, or look up someone you admire in <Link href="/celebrity-birth-charts">the library</Link>.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
