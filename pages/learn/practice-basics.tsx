import Head from 'next/head'
import Link from 'next/link'
import { Fold, LessonPage } from '@/components/redesign/Learn'

// Practice for Level 1 (learning path, owner "continue" 2026-12-07).
// Positions are the site's own chart_data; Swift's Moon span from
// daySpans('1989-12-13'): 28°17' Gemini at midnight to 12°43' Cancer at 23:59.
const TITLE = 'Astrology Practice: Read the Big Three on Real Charts'
const DESC = 'Four practice questions on real birth charts: find the Sun, Moon and rising sign, name the element and mode, and work out why one famous chart has no Moon sign.'

const B = '/celebrity-birth-charts/beyonce'
const Z = '/celebrity-birth-charts/zendaya'
const T = '/celebrity-birth-charts/taylor-swift'

export default function PracticeBasics() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/practice-basics" />
      </Head>
      <LessonPage title="Practice: the basics" lead={<p>Three real charts, four questions. Open each chart, answer in your head, then open the answer.</p>}
        links={[
          { href: '/blog/the-big-three-astrology-sun-moon-rising', title: 'The Big Three', sub: 'If a question stumped you' },
          { href: '/zodiac-signs', title: 'The twelve signs', sub: 'Elements and modes, sign by sign' },
          { href: '/birth-chart', title: 'Now do yours', sub: 'Free, no account needed' },
        ]}>
        <h2>The charts</h2>
        <ul>
          <li><Link href={B}>Beyoncé</Link>: September 4, 1981, 9:47 in the evening, Houston. Rated AA.</li>
          <li><Link href={Z}>Zendaya</Link>: September 1, 1996, 6:01 in the evening, Walnut Creek, California. Rated AA.</li>
          <li><Link href={T}>Taylor Swift</Link>: December 13, 1989, West Reading, Pennsylvania. No reliable birth time.</li>
        </ul>

        <h2>Questions</h2>
        <Fold title="1. What are Beyoncé’s Sun, Moon and rising signs?">
          <p>Virgo Sun, Scorpio Moon, Aries rising. The rising sign is at 29° Aries, within a degree of Taurus, so a birth time a few minutes later could have changed it. Her time is rated AA, from a birth record, which is why the page can trust it.</p>
        </Fold>
        <Fold title="2. Zendaya’s Big Three: which elements and modes?">
          <p>Virgo Sun (earth, mutable), Taurus Moon (earth, fixed), Aquarius rising (air, fixed). Two earth signs and one air sign; two fixed and one mutable. Astrologers would start from “practical and steady,” with an Aquarius first impression that comes across a little cooler and more independent than the rest of the chart.</p>
        </Fold>
        <Fold title="3. Taylor Swift’s page shows her Sun sign but no Moon sign and no rising sign. Why?">
          <p>There is no reliable birth time, so there is no rising sign: the rising sign changes about every two hours. The Moon is the surprise. Usually the date alone gives the Moon sign, but on December 13, 1989, the Moon moved from 28° Gemini at midnight to 12° Cancer by the end of the day. Without the time we can’t say which side of the line she was born on, so the page leaves it blank instead of guessing. Her Sun was in Sagittarius all day, so that one is certain. See <Link href="/blog/what-to-do-without-birth-time">no birth time?</Link></p>
        </Fold>
        <Fold title="4. Beyoncé has five planets in Libra. What element and mode is Libra?">
          <p>Air and cardinal. Five planets in one sign is a stellium, which you’ll meet properly in Level 3. Libra is the sign of partnership and balance, and cardinal signs start things.</p>
        </Fold>

        <p>Got all four? You know enough to read the top of any chart. Level 2 goes underneath: <Link href="/astrology-planets">the planets</Link>.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
