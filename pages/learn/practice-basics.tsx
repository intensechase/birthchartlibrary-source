import Head from 'next/head'
import Link from 'next/link'
import { LessonPage } from '@/components/redesign/Learn'
import PracticeChart from '@/components/redesign/PracticeChart'
import { Glyph } from '@/components/redesign/SkyParts'
import { StillTiles } from '@/components/redesign/StillChart'
import { SWIFT_MOON, SWIFT_RISING } from '@/lib/practice-basics'
import { DISC, ELEMENT_OF, GROUP_COLOR, MODE_OF, SIGN_NAMES } from '@/lib/redesign/astro'

// Practice for Level 1 (learning path, owner "continue" 2026-12-07; the questions moved into the picture 1/1/2027).
// Positions are the site's own chart data, checked by scripts/check-practice-basics.ts.
const TITLE = 'Astrology Practice: Read the Big Three on Real Charts'
const DESC = 'Seven practice questions on real birth charts: find the Sun, Moon, and rising sign, name the element and mode, and work out why one famous chart has no Moon sign.'

const HERS: Record<string, string> = { Virgo: 'Sun', Taurus: 'Moon', Aquarius: 'Rising' }
const colorOf = (s: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[s]]]

/** Every sign by element (down) and mode (across), with Zendaya's three lit. */
function SignTable() {
  const modes = ['Cardinal', 'Fixed', 'Mutable']
  return (
    <table className="pbgrid">
      <caption>Zendaya&rsquo;s three among all twelve signs</caption>
      <thead><tr><td />{modes.map(m => <th key={m} scope="col">{m}</th>)}</tr></thead>
      <tbody>{['Fire', 'Earth', 'Air', 'Water'].map(e => (
        <tr key={e} style={{ '--k': GROUP_COLOR[e] } as React.CSSProperties}><th scope="row">{e}</th>{modes.map(m => {
          const s = SIGN_NAMES.find(n => ELEMENT_OF[n] === e && MODE_OF[n] === m)!
          return <td key={m} className={HERS[s] ? 'on' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><Glyph id={s} x={12} y={12} s={24} color="currentColor" /></svg>{s}{HERS[s] ? <b>{HERS[s]}</b> : null}</td>
        })}</tr>))}</tbody>
    </table>
  )
}

/** December 13, 1989, midnight to midnight: what held still and what didn't. */
function SwiftDay() {
  const moon: [number, number][] = [[0, 2], [SWIFT_MOON.turns, 3]]
  const lanes: [string, string, string, [number, number][]][] = [
    ['SUN', 'Sun', 'Sagittarius all day', [[0, 8]]],
    ['MOON', 'Moon', 'Gemini, then Cancer at 2:49 a.m.', moon],
    ['RISING', 'Rising', 'all twelve signs', SWIFT_RISING],
  ]
  return (
    <figure className="tmfig pbday"><figcaption>Taylor Swift&rsquo;s birthday, midnight to midnight. Each color change is a new sign.</figcaption>
      <ul className="tmrows">{lanes.map(([id, name, say, parts]) => (
        <li key={id}><span className="hcoin" style={{ background: DISC[id] }} aria-hidden="true"><svg viewBox="0 0 24 24"><Glyph id={id === 'RISING' ? 'ascendant' : id} x={12} y={12} s={24} color="#12162E" /></svg></span>
          <div><p><b>{name}</b><span>{say}</span></p><div className="tmbar">{parts.map(([at, s], i) => <i key={at} style={{ left: `${at / 14.4}%`, width: `${((parts[i + 1]?.[0] ?? 1440) - at) / 14.4}%`, background: colorOf(s) }} />)}</div></div></li>
      ))}</ul>
    </figure>
  )
}

export default function PracticeBasics() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/practice-basics" />
      </Head>
      <LessonPage title="Practice: the basics" lead={<p>Seven questions, three real charts, and nobody&rsquo;s keeping score.</p>}
        picture={<PracticeChart />}
        links={[
          { href: '/blog/the-big-three-astrology-sun-moon-rising', title: 'The Big Three', sub: 'If a question stumped you' },
          { href: '/zodiac-signs', title: 'The twelve signs', sub: 'Elements and modes, sign by sign' },
          { href: '/celebrity-birth-charts', title: 'More charts to practice on', sub: 'Pick someone you know well' },
        ]}>
        <h2>Zendaya: two earth, two fixed</h2>
        <p><Link href="/celebrity-birth-charts/zendaya">Zendaya</Link> was born September 1, 1996, at 6:01 in the evening in Walnut Creek, California. Find her three signs in the table. Two share a row, and two share a column.</p>
        <SignTable />
        <p>An astrologer would start from &ldquo;practical and steady.&rdquo; That&rsquo;s the two earth signs. Taurus and Aquarius are both fixed, so add &ldquo;hard to talk out of things.&rdquo; Her Aquarius rising is what strangers meet first, and it comes across a little cooler and more independent than the rest of the chart.</p>

        <h2>Beyonc&eacute;: minutes away from Taurus</h2>
        <p><Link href="/celebrity-birth-charts/beyonce">Beyonc&eacute;</Link> was born September 4, 1981, at 9:47 in the evening in Houston. Aries was almost done rising.</p>
        <div className="pbtwo"><StillTiles cells={[['At 9:47 p.m.', 'Aries rising', 'Aries'], ['At 9:57 p.m.', 'Taurus rising', 'Taurus']]} /></div>
        <p>This is why astrologers ask for the exact time. Hers comes from a birth record, rated AA, the best rating there is, so her page can trust it.</p>

        <h2>Taylor Swift: one sign for certain</h2>
        <p><Link href="/celebrity-birth-charts/taylor-swift">Taylor Swift</Link> was born December 13, 1989, in West Reading, Pennsylvania, and there&rsquo;s no reliable birth time. Here&rsquo;s what each of her three did that day.</p>
        <SwiftDay />
        <p>Cancer covers most of the day, so it&rsquo;s the better bet for her Moon. It&rsquo;s still a bet, so her page leaves the Moon sign blank. If you don&rsquo;t have your own time, see <Link href="/blog/what-to-do-without-birth-time">what you can still read</Link>.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
