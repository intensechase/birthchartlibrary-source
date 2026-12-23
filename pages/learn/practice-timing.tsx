import Head from 'next/head'
import Link from 'next/link'
import { Fold, LessonPage } from '@/components/redesign/Learn'

// Practice for Level 4 (learning path, 2026-12-07). Dates computed with the
// site's engine (buildChart, Concord CA): Saturn at natal 26°31' Scorpio on
// 1985-01-22, 1985-04-22 (retrograde), 1985-10-17; opposite it (26°31' Taurus)
// on 2000-06-30, 2000-12-01 (retrograde), 2001-03-18. Progressed Sun: 0.954°
// a day, 12.52° to 0 Leo, about 13 days, so about age 13.
const TITLE = 'Astrology Practice: Saturn Return and Progressions on a Real Chart'
const DESC = 'Work out a real Saturn return, Saturn opposition and progressed Sun from one birth chart, with the dates checked against the ephemeris.'

const H = '/celebrity-birth-charts/tom-hanks'

export default function PracticeTiming() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/practice-timing" />
      </Head>
      <LessonPage title="Practice: timing" lead={<p>Back to the chart from <Link href="/learn/read-a-chart">Read a chart with me</Link>. <Link href={H}>Tom Hanks</Link> was born July 9, 1956, with Saturn at 26°31′ Scorpio and the Sun at 17°29′ Cancer. Work these out with a pencil before you open the answers.</p>}
        links={[
          { href: '/calculators/saturn-return', title: 'Saturn return calculator', sub: 'Now find your own dates' },
          { href: '/blog/saturn-return-explained', title: 'The Saturn return', sub: 'The full cycle' },
          { href: '/blog/progressed-chart-explained', title: 'Progressions', sub: 'A day for a year' },
          { href: '/start#path', title: 'Back to the path', sub: 'You finished the last level' },
        ]}>
        <h2>Questions</h2>
        <Fold title="1. Roughly when was his first Saturn return?">
          <p>Saturn takes about 29.5 years to go around, so about 29.5 years after July 1956: early 1986, give or take. The real answer is a little earlier, because the exact degree matters. See the next question.</p>
        </Fold>
        <Fold title="2. Saturn crossed 26°31′ Scorpio three times. Why three, and when?">
          <p>January 22, 1985, then April 22, 1985, then October 17, 1985. The middle one happened while Saturn was retrograde: it passed the degree, backed up over it, then went forward over it one last time. Slow planets often make three passes like this. So the return ran through most of 1985, when he was 28 and 29.</p>
        </Fold>
        <Fold title="3. When was his Saturn opposition?">
          <p>Half a cycle later, with Saturn at 26°31′ Taurus: June 30, 2000, December 1, 2000 (retrograde) and March 18, 2001. He was 43 and 44, right where the <Link href="/blog/the-saturn-opposition">Saturn opposition lesson</Link> says to look.</p>
        </Fold>
        <Fold title="4. His progressed Sun moved from Cancer into Leo. At about what age?">
          <p>In progressions one day after birth stands for one year of life. In July the Sun moves about 0.95 of a degree a day, and his Sun needed about 12.5 degrees to reach 0° Leo. 12.5 divided by 0.95 is about 13 days, so about age 13. Someone born at 2° Cancer would wait nearly 30 years for the same change, which is why the age always depends on the birth degree.</p>
        </Fold>
        <Fold title="5. He turned 29 on July 9, 1985. Was Saturn exactly on his natal Saturn that day?">
          <p>No. By then Saturn had already crossed twice and was still retrograde, moving back away from the degree. It turned around and made the third pass in October. A birthday is a calendar date; a return happens when a planet reaches a degree. That gap is why astrologers talk about a Saturn return as a season rather than a day.</p>
        </Fold>

        <p>That is the whole path. From here, the best teacher is a chart you know: <Link href="/birth-chart">yours</Link>, or anyone in <Link href="/celebrity-birth-charts">the library</Link>.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
