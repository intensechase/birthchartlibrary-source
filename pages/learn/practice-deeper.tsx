import Head from 'next/head'
import Link from 'next/link'
import { Fold, LessonPage } from '@/components/redesign/Learn'

// Practice for Level 3 (learning path, 2026-12-07). Madonna's positions are
// the site's chart_data (AA): ASC 8°15' Virgo, Sun 23 Leo h12, Moon 11 Virgo h1,
// Mercury 5 Virgo h12 R, Venus 0 Leo h11, Mars 15 Taurus h9, Jupiter 26 Libra h2,
// Saturn 19 Sagittarius h4 R, Uranus 12 Leo h12, Neptune 2 Scorpio h3, Pluto 1 Virgo h12.
// Dignities per Lilly's table in /blog/planetary-dignity-rulership-exaltation.
const TITLE = 'Astrology Practice: Dignity, Retrogrades and Stelliums on a Real Chart'
const DESC = 'Practice the finer points on one real birth chart: mark each planet’s dignity, find the retrograde planets and the stelliums, and make the case for a dominant planet.'

const M = '/celebrity-birth-charts/madonna'

export default function PracticeDeeper() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/practice-deeper" />
      </Head>
      <LessonPage title="Practice: going deeper" lead={<p>One chart, worked hard. Open <Link href={M}>Madonna’s chart</Link> (August 16, 1958, 7:05 in the morning, Bay City, Michigan, rated AA) and keep it beside you.</p>}
        links={[
          { href: '/blog/planetary-dignity-rulership-exaltation', title: 'Rulers and dignity', sub: 'The full table' },
          { href: '/blog/finding-your-dominant-planet', title: 'Your dominant planet', sub: 'The tally method' },
          { href: '/blog/stellium-meaning-astrology', title: 'Stelliums', sub: 'Crowds in one sign or house' },
        ]}>
        <h2>Questions</h2>
        <Fold title="1. Mark the dignity of each of the seven traditional planets.">
          <ul>
            <li>Sun in Leo: domicile, its own sign.</li>
            <li>Moon in Virgo: no major dignity (neither rules nor is exalted, not in detriment or fall).</li>
            <li>Mercury in Virgo: domicile and exaltation at once, the strongest place Mercury can be.</li>
            <li>Venus in Leo: no major dignity.</li>
            <li>Mars in Taurus: detriment, the sign opposite Scorpio, one of the signs it rules.</li>
            <li>Jupiter in Libra: no major dignity.</li>
            <li>Saturn in Sagittarius: no major dignity.</li>
          </ul>
          <p>Two strong (Sun, Mercury), one weak (Mars), four with no major dignity. Most charts look like this: a few planets with standing, most without, which is ordinary. (Lilly also counted smaller dignities, triplicity, term and face; it's a day chart, so none of those four holds triplicity.)</p>
        </Fold>
        <Fold title="2. Which planets were retrograde?">
          <p>Mercury and Saturn. Saturn is retrograde for about four and a half months a year, so plenty of people share it. A retrograde Mercury, in its own sign, is the more personal one: astrologers read it as a mind that rethinks, edits and goes back over things.</p>
        </Fold>
        <Fold title="3. Find the stelliums, by sign and by house.">
          <p>By sign: three planets in Leo (Sun, Venus, Uranus) and three in Virgo (Moon, Mercury, Pluto), with the Ascendant in Virgo as well. By house: four planets in the 12th (Sun, Mercury, Uranus, Pluto). The house count needs her birth time; the sign count would hold without it.</p>
          <p>A 12th house stellium is a nice puzzle for someone famous for being looked at. The 12th is traditionally the hidden house. One common reading: a lot of the real work happens out of sight, and the public sees the finished show.</p>
        </Fold>
        <Fold title="4. Make the case for her dominant planet.">
          <p>Mercury has the strongest case. It rules her rising sign (Virgo), so it is the chart ruler; it is in its own sign and exaltation; it sits less than three degrees from the Ascendant; and Virgo also holds her Moon and Pluto. The Sun is runner up: in its own sign and leading the Leo group. A tally like the one in <Link href="/blog/finding-your-dominant-planet">the dominant planet lesson</Link> comes out the same way.</p>
        </Fold>

        <p>That’s Level 3. Level 4 adds time: what happens when today’s sky meets the birth chart, starting with <Link href="/blog/moon-phases-meaning">Moon phases</Link>.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
