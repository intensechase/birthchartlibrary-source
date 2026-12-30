import Head from 'next/head'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { GROUP_COLOR } from '@/lib/redesign/astro'
import { LessonPage } from '@/components/redesign/Learn'
import FourAngles, { AnglePill } from '@/components/redesign/FourAngles'

// Learning path lesson (owner OK 2026-12-06): the four angles.
const TITLE = 'The Four Angles: Ascendant, Midheaven, Descendant and IC'
const DESC = 'The four points where the horizon and the meridian cross the zodiac: the rising sign, the Midheaven, the Descendant and the IC. What each one is, and why they need a birth time.'

// Frida Kahlo's rising sign at her recorded time and half an hour later (lib/day-sky.ts: 143.37 and 150.28 degrees).
const HALF_HOUR = [
  { time: '8:30 a.m.', sign: 'Leo rising', note: 'her recorded time', k: GROUP_COLOR.Fire },
  { time: '9:00 a.m.', sign: 'Virgo rising', note: 'half an hour later', k: GROUP_COLOR.Earth },
]

export default function AnglesLesson() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/learn/angles" />
      </Head>
      <LessonPage title="The four angles" picture={<FourAngles />} lead={<p>Two lines run through every chart: the horizon and the meridian. Where they cross the zodiac you get four points, and astrologers treat them as the most sensitive places in the chart.</p>}
        links={[
          { href: '/rising-signs', title: 'Rising signs', sub: 'The Ascendant, sign by sign' },
          { href: '/astrology-houses/10', title: 'The 10th house', sub: 'The house the Midheaven begins' },
          { href: '/astrology-houses', title: 'All twelve houses', sub: 'Where in life each planet shows up' },
        ]}>
        <h2>Two lines, four points</h2>
        <p>Stand outside at the moment of a birth. The horizon is the line where the sky meets the ground. The meridian is the line that runs from due north, straight over your head, to due south. Each line crosses the band of the zodiac in two places, so a chart has four angles:</p>
        <ul className="falines">
          <li><AnglePill id="AC" /><strong>The Ascendant</strong> (AC): the degree of the zodiac rising on the eastern horizon. This is the <Link href="/rising-signs">rising sign</Link>.</li>
          <li><AnglePill id="MC" /><strong>The Midheaven</strong> (MC, from the Latin <em>medium coeli</em>, middle of the sky): the degree of the zodiac crossing the meridian above the horizon. From northern latitudes that is due south, which is not the same as straight overhead.</li>
          <li><AnglePill id="DC" /><strong>The Descendant</strong> (DC): the degree setting on the western horizon, always exactly opposite the Ascendant.</li>
          <li><AnglePill id="IC" /><strong>The IC</strong> (<em>imum coeli</em>, bottom of the sky): the degree crossing the meridian below the horizon, always exactly opposite the Midheaven.</li>
        </ul>
        <p>In the house system this site uses, Placidus, the four angles are the starting lines of the 1st, 10th, 7th and 4th houses. That is why astrologers call those four the angular houses.</p>

        <h2>Why they need a birth time</h2>
        <figure className="fatwo">
          <figcaption>Frida Kahlo’s chart, half an hour apart</figcaption>
          <div className="dstiles">{HALF_HOUR.map(h => <div key={h.time} className="dstile" style={{ ['--k' as string]: h.k } as CSSProperties}><small className="role">{h.time}</small><b>{h.sign}</b><small>{h.note}</small></div>)}</div>
        </figure>
        <p>The Earth turns once a day, so the whole zodiac passes over the horizon and the meridian every 24 hours. On average the angles move about one degree every four minutes. A birth time that is off by half an hour can move the Ascendant by seven or eight degrees, sometimes into the next sign.</p>
        <p>Place matters too. The same moment gives a different horizon in London than in Los Angeles. So the angles need the date, the time and the place. Without a time, a chart has no angles and no houses, and our chart pages leave them out rather than guess.</p>
        <p>The four angles don’t always sit at neat right angles to each other. Away from the equator, some signs rise quickly and others slowly, so the distance from the Ascendant to the Midheaven can be well under or well over 90 degrees.</p>

        <h2>What astrologers read in each one</h2>
        <p>The meanings come from the houses each angle begins. In the tradition William Lilly wrote down in <em>Christian Astrology</em> (1647):</p>
        <ul className="falines">
          <li><AnglePill id="AC" /><strong>Ascendant, 1st house:</strong> the body, the manner, the first impression. Its ruling planet is called the chart ruler.</li>
          <li><AnglePill id="MC" /><strong>Midheaven, 10th house:</strong> career, rank, reputation, the public life. Lilly gave the 10th to the mother. Many modern astrologers leave the parents to the chart as a whole.</li>
          <li><AnglePill id="DC" /><strong>Descendant, 7th house:</strong> marriage and partners, and also open enemies: anyone you deal with face to face.</li>
          <li><AnglePill id="IC" /><strong>IC, 4th house:</strong> home, land, family roots, and what Lilly called the end of any matter. Lilly gave the 4th house to the father.</li>
        </ul>
        <p>A quick way to hold them: the horizon is about you and other people (AC and DC). The meridian is about private life and public life (IC and MC).</p>

        <h2>Planets on the angles</h2>
        <p>A planet within a few degrees of an angle is called angular, and most astrologers read it as one of the loudest voices in the chart, whatever sign it is in. One example is <Link href="/celebrity-birth-charts/robin-williams">Robin Williams</Link>: his Mercury, the planet of talk, sits at the top of his chart.</p>
        <p>To find yours, <Link href="/birth-chart">make your chart</Link> with a birth time and look at the AC, MC, DC and IC lines on the wheel, then check which planets sit close to them.</p>
      </LessonPage>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
