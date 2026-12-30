import Head from 'next/head'
import Link from 'next/link'
import { LessonPage } from '@/components/redesign/Learn'
import { ChartDefs, ChartStill, Discs, StillTiles } from '@/components/redesign/StillChart'
import { INVENTED } from '@/lib/read-chart'

// Learning path lesson (owner OK 2026-12-06): from single placements to one
// reading. The worked example is an invented chart, checked to be possible
// (full Moon at noon near the winter solstice, mid northern latitude).
const TITLE = 'Putting a Birth Chart Together: From Placements to One Reading'
const DESC = 'You know what each placement means. Now read them as one person: what to weigh first, how to spot a theme, and what to do when two parts of a chart disagree. With a worked example.'

// How loud a line is: five bars for the first on the list, one for the last.
const Loud = ({ n }: { n: number }) => <span className="rcvol" aria-hidden="true">{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= n ? 'on' : undefined} />)}</span>

export default function PuttingItTogetherLesson() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/putting-it-together" />
      </Head>
      <LessonPage still title="Putting it together" lead={<p>Reading placements one at a time is like reading a recipe one ingredient at a time. Every line is true, and you still don’t know what’s for dinner.</p>}
        links={[
          { href: '/astrology-interpretations', title: 'The interpretation library', sub: 'Look up any placement' },
          { href: '/celebrity-birth-charts', title: 'Practice on a real chart', sub: 'Pick someone you know well' },
          { href: '/birth-chart', title: 'Make your chart', sub: 'Free, no account needed' },
        ]}>
        <h2>Weigh before you read</h2>
        <p>Not every line in a chart speaks at the same volume. Most astrologers start with the same short list, roughly in this order:</p>
        <ol className="rcloud">
          <li><Loud n={5} /><strong>The Sun, the Moon and the Ascendant.</strong> The <Link href="/blog/the-big-three-astrology-sun-moon-rising">Big Three</Link>: what you aim at, what you need, how you come across.</li>
          <li><Loud n={4} /><strong>The chart ruler.</strong> The planet that rules the rising sign. Its sign and house say where the whole chart puts its effort.</li>
          <li><Loud n={3} /><strong>Planets on the angles.</strong> Anything within a few degrees of the Ascendant, Midheaven, Descendant or IC (see <Link href="/learn/angles">the four angles</Link>).</li>
          <li><Loud n={2} /><strong>The tightest aspects.</strong> An aspect within a degree or two counts for more than one at the edge of its orb. Aspects to the Sun, Moon or chart ruler count most.</li>
          <li><Loud n={1} /><strong>Crowds and strength.</strong> A <Link href="/blog/stellium-meaning-astrology">stellium</Link>, a planet in its own sign or exaltation (<Link href="/blog/planetary-dignity-rulership-exaltation">dignity</Link>), or one planet that keeps turning up.</li>
        </ol>
        <p>No birth time? Then skip the Ascendant, the chart ruler, the angles and the houses, and read the Sun, the Moon (if it held one sign all day) and the aspects. That is still plenty.</p>

        <h2>Listen for repeats</h2>
        <p>A common teaching rule: a theme that shows up once is a detail, and a theme that shows up three times is the person. The repeats rarely look alike. The same idea can arrive as a sign, a house and a planet:</p>
        <ul className="seasons">
          <li><Discs of={['Venus', 'Libra', '7']} />Venus rising, the Sun in Libra and a busy 7th house all say “other people.”</li>
          <li><Discs of={['Mars', 'Aries', '1']} />Mars on the Midheaven, an Aries Moon and the Sun in the 1st house all say “go first.”</li>
          <li><Discs of={['Saturn', 'Capricorn', '10']} />Saturn conjunct the Sun, a Capricorn Ascendant and planets in the 10th all say “earn it.”</li>
        </ul>
        <p>When you find a repeat, write it down in plain words. That sentence is the backbone of the reading. Everything else adds detail to it or argues with it.</p>

        <h2>When the chart argues with itself</h2>
        <p>It will. Everybody’s does. A fiery Sun with a careful Moon isn’t an error; it describes someone who acts boldly in public and worries about it at home. Don’t average the two into something lukewarm.</p>
        <StillTiles cells={[['In public', 'Sun', 'Sun'], ['In private', 'Moon', 'Moon'], ['With strangers', 'Rising', 'Rising']]} />
        <p>Ask where each one shows up: the Sun and Midheaven in public, the Moon and IC in private, the Ascendant with strangers, the Descendant with partners.</p>

        <h2>A worked example</h2>
        <p>Here is an invented chart, simple enough to hold in your head: Capricorn Sun in the 10th house, Cancer Moon in the 4th, Aries rising, Mars in Capricorn in the 10th.</p>
        <ChartDefs chart={INVENTED} />
        <ChartStill chart={INVENTED} lit={{ planets: ['SUN', 'MOON', 'MARS'], signs: ['Aries', 'Cancer', 'Capricorn'], house: [4, 10], line: ['SUN', 'MOON', 'hard'], rising: true, cap: 'The dashed line is the pull between the Sun, at the top, and the Moon, at the bottom.' }} />
        <ol className="rcsteps5">
          <li><Discs of={['Sun', 'Moon', 'Rising']} /><strong>The Big Three.</strong> Capricorn Sun: aims at something solid and earned. Cancer Moon: needs home and its people. Aries rising: comes across direct and quick.</li>
          <li><Discs of={['Aries', 'Mars']} /><strong>The chart ruler.</strong> Aries is ruled by Mars. Mars is in Capricorn, its exaltation, in the 10th house of career. The effort of the whole chart points at work and reputation.</li>
          <li><Discs of={['Capricorn', '10', 'Mars']} /><strong>Repeats.</strong> Capricorn twice (Sun and Mars), the 10th house twice (Sun and Mars), and Mars both ruling the chart and sitting in its exaltation. Three ways of saying “ambition.” That’s the backbone.</li>
          <li><Discs of={['Sun', 'Moon']} /><strong>The argument.</strong> The Moon sits opposite the Sun: this person was born at a full Moon. The Moon is at the bottom of the chart in its own sign, and the Sun is at the top. Astrologers would read a pull between the career and the kitchen table, with both sides strong. Neither wins, and neither should be read as the “real” one.</li>
          <li className="rcone"><strong>One sentence.</strong> Driven, public and fast to act, with a private life that matters just as much and keeps asking for them to come home.</li>
        </ol>
        <p>That sentence came from four placements. A real chart has more, and most of it adds detail rather than changing the picture.</p>

        <h2>Then check it against a life</h2>
        <p>The best practice is a chart whose owner you already know. Pick someone in <Link href="/celebrity-birth-charts">the library</Link>, write your one sentence before you read their bio, then see what fits and what doesn’t. The misses teach as much as the hits.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
