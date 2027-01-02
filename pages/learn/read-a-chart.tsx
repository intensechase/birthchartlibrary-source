import Head from 'next/head'
import Link from 'next/link'
import { Fold, LessonPage } from '@/components/redesign/Learn'
import { ChartDefs, ChartStill, Discs, StillTiles } from '@/components/redesign/StillChart'
import { HANKS, STREEP } from '@/lib/read-chart'

// Learning path lesson (owner OK 2026-12-07, item 2 of the redesign list):
// one real chart read in the order of "Putting it together". Positions are
// the site's own (chart_data for tom-hanks and meryl-streep, AA times);
// orbs worked out from those longitudes. Life facts are the ones already on
// his profile. Practice answers fold so the reader can try first.
const TITLE = 'Read a Birth Chart With Me: Tom Hanks, Step by Step'
const DESC = 'A real birth chart read in order: the Big Three, the chart ruler, a planet on the Midheaven, the tightest aspect and the repeats, using Tom Hanks. Then try one yourself.'

const H = '/celebrity-birth-charts/tom-hanks'

export default function ReadAChartLesson() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/read-a-chart" />
      </Head>
      <LessonPage still title="Read a chart with me" lead={<p>Everything so far, on one real chart. Open <Link href={H}>Tom Hanks’s chart</Link> in another tab and follow along.</p>}
        links={[
          { href: H, title: 'Tom Hanks’s chart', sub: 'The full page, with his story' },
          { href: '/celebrity-birth-charts/meryl-streep', title: 'Meryl Streep’s chart', sub: 'For the practice questions' },
          { href: '/celebrity-birth-charts', title: 'Pick your own', sub: 'Every chart in the library' },
        ]}>
        <h2>The data first</h2>
        <ChartDefs chart={HANKS} />
        <StillTiles cells={[['Rising', 'Virgo'], ['Midheaven', 'Gemini'], ['Birth time', 'Rated AA']]} />
        <p>Born July 9, 1956, at 11:17 in the morning, in Concord, California. The time comes from his birth record, which earns it the top Rodden rating, AA. That matters: with a time this good we can read the rising sign, the houses and the angles with confidence. Rising sign 21°45′ Virgo, Midheaven 20°41′ Gemini, Placidus houses.</p>

        <h2>Step 1: the Big Three</h2>
        <ChartStill chart={HANKS} lit={{ planets: ['SUN', 'MOON'], signs: ['Cancer', 'Leo', 'Virgo'], rising: true, cap: 'Tom Hanks\u2019s three: Sun in Cancer, Moon in Leo, and Virgo rising.' }} />
        <ul className="seasons">
          <li><Discs of={['Sun', 'Cancer', '10']} /><strong>Sun in Cancer</strong>, 17°, in the 10th house. The aim: home, family, looking after people. And it sits in the house of career and reputation, the most public spot in the chart.</li>
          <li><Discs of={['Moon', 'Leo', '11']} /><strong>Moon in Leo</strong>, 10°, in the 11th house. The need: to be seen, to be liked, to have people glad they came. The 11th is friends, groups and audiences.</li>
          <li><Discs of={['Rising', 'Virgo']} /><strong>Virgo rising.</strong> The first impression: modest, tidy, useful. Not the entrance you’d expect from a movie star, which is rather the point.</li>
        </ul>
        <p>Already there’s a pull. A private sign in a public house, and a Moon that wants applause behind a rising sign that would rather fix the lighting.</p>

        <h2>Step 2: the chart ruler</h2>
        <StillTiles cells={[['Rising', 'Virgo'], ['Its ruler', 'Mercury'], ['Mercury is in', 'Cancer']]} />
        <p>Virgo is ruled by Mercury, so Mercury is the chart ruler. It sits in Cancer, also in the 10th house, about twelve degrees from the Sun. The planet that steers the whole chart points at the same place the Sun does: work, in public. Mercury is words, scripts and timing. In Cancer it talks about home.</p>

        <h2>Step 3: planets on the angles</h2>
        <ChartStill chart={HANKS} lit={{ planets: ['VENUS', 'MARS'], angles: true, cap: 'Venus is next to the Midheaven, and Mars is close to the Descendant.' }} />
        <p>Venus is at 22°50′ Gemini, about two degrees from the Midheaven. That is as angular as it gets, and astrologers would call it one of the loudest planets in this chart. Venus is charm and being liked; Gemini is talk; the Midheaven is the public face. Our engine also has Venus retrograde at his birth, which astrologers read as charm that turns inward and gets thought over.</p>
        <p>One more for the careful reader: Mars at 17° Pisces sits in the 6th house, but only about four and a half degrees before the Descendant (21°45′ Pisces). Many astrologers count a planet that close to a cusp as already working in the next house, the 7th of partners. See <Link href="/learn/house-systems">house systems</Link> for why borders matter.</p>

        <h2>Step 4: the tightest aspects</h2>
        <ChartStill chart={HANKS} lit={{ planets: ['SUN', 'MARS'], signs: ['Cancer', 'Pisces'], line: ['SUN', 'MARS', 'easy'], cap: 'The solid line is the trine between his Sun and Mars. Blue means easy.' }} />
        <p>The Sun at 17°29′ Cancer and Mars at 17°20′ Pisces are 120 degrees apart to within about a tenth of a degree: a trine, about as exact as trines get. Two water signs, easy flow. The drive (Mars) and the aim (the Sun) pull the same way, without a fight.</p>
        <StillTiles cells={[['Slow', 'Saturn'], ['Slow', 'Pluto'], ['Apart', '89.5°']]} />
        <p>There is another very tight one: Saturn in Scorpio square Pluto in Leo, half a degree off exact. But Saturn and Pluto move slowly, so nearly everyone born in that part of 1956 has it. It says more about a generation than about him. That is the lesson in miniature: tight aspects count most when they involve a fast, personal point like the Sun, the Moon or the chart ruler.</p>

        <h2>Step 5: listen for repeats</h2>
        <ChartStill chart={HANKS} lit={{ planets: ['SUN', 'MERCURY', 'VENUS'], house: 10, cap: 'Three planets in one house: the 10th, for public life.' }} />
        <ul className="seasons">
          <li><Discs of={['10', 'Sun', 'Mercury', 'Venus']} /><strong>The 10th house, three times:</strong> the Sun, Mercury, and Venus are all in it, and Venus is right by the Midheaven. Public life is the loudest theme in the chart.</li>
          <li><Discs of={['Mercury', 'Virgo', 'Gemini']} /><strong>Mercury, three times:</strong> it rules the chart, Virgo rising is its sign, and Venus is in Gemini, Mercury’s other sign. Words, craft, getting the details right.</li>
          <li><Discs of={['Cancer', 'Sun', 'Mercury']} /><strong>Cancer, twice:</strong> Sun and Mercury. Home, belonging, looking after people.</li>
        </ul>

        <h2>Step 6: the argument</h2>
        <StillTiles cells={[['His Sun sign', 'Cancer'], ['Its house', '10th']]} />
        <p>Cancer wants to be home. The 10th house is the least private place in a chart. Astrologers would not average those into “a bit of both.” They would read someone who brings home onto the stage: a public career built on being the person audiences trust.</p>

        <h2>Step 7: one sentence</h2>
        <p className="rcone">A homebody’s Sun at the top of the chart, charm on the Midheaven and a craftsman’s rising sign: the most trusted face in the room, who would still rather talk about the work.</p>

        <h2>Then check it against the life</h2>
        <p>Now read <Link href={H}>his profile</Link>. A childhood of constant moving, a career that made him the actor who feels most like home, Best Actor two years running for Philadelphia and Forrest Gump, a marriage to Rita Wilson since 1988, and a private hobby of restoring manual typewriters. The chart doesn’t explain any of that, and plenty of people share pieces of it. But you can see why astrologers like this chart for teaching.</p>

        <h2>Your turn</h2>
        <p>Open <Link href="/celebrity-birth-charts/meryl-streep">Meryl Streep’s chart</Link> (born June 22, 1949, 8:05 in the morning, Summit, New Jersey, rated AA). Try each question before you open the answer.</p>
        <ChartDefs chart={STREEP} />
        <ChartStill chart={STREEP} lit={{ planets: Object.keys(STREEP.place), rising: true, cap: 'Meryl Streep\u2019s chart. The numbers are the houses.' }} />
        <Fold title="1. What is her chart ruler, and where is it?">
          <p>She has Leo rising, and Leo is ruled by the Sun. Her Sun is at 0°43′ Cancer in the 11th house: groups, colleagues, the people you work alongside.</p>
        </Fold>
        <Fold title="2. Which planet sits right on top of her Sun?">
          <p>Uranus, at 0°44′ Cancer, about two hundredths of a degree away. Uranus is slow, but a conjunction to the Sun is personal, because the Sun only stays on that degree for a day. Astrologers read Uranus on the Sun as originality and a dislike of being typecast.</p>
        </Fold>
        <Fold title="3. Her Moon is in Taurus. What is its dignity, and which house is it in?">
          <p>Taurus is the Moon’s exaltation, one of its two strongest signs (see <Link href="/blog/planetary-dignity-rulership-exaltation">dignity</Link>). It sits in the 10th house, the public one, the same house as Tom Hanks’s Sun.</p>
        </Fold>
        <Fold title="4. Mercury and Mars: what do they have in common?">
          <p>Both are in Gemini, in the 11th house, about a degree and a half apart: a conjunction. Thought and action fused, in the sign of voices. Make of that what you will for an actor famous for accents.</p>
        </Fold>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
