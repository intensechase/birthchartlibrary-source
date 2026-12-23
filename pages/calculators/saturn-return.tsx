import Head from 'next/head'
import Link from 'next/link'
import { useRef, useState } from 'react'
import type { GetStaticProps } from 'next'
import { breadcrumbSchema, faqSchema, toolSchema, jsonLd } from '@/lib/schema'
import { Crumbs, Fold, NextLinks, Prose } from '@/components/redesign/Learn'
import { ToolDoors } from '@/components/redesign/ChartTool'
import { SaturnForm, SaturnResult, useOwnSaturn, monthYear, shortMonth } from '@/components/redesign/SaturnReturn'
import SaturnWheel from '@/components/redesign/SaturnWheel'
import { Disc } from '@/components/redesign/Disc'
import { DISC, ELEMENT_OF, GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import ToolShare from '@/components/redesign/ToolShare'
import type { HomePerson } from '@/lib/redesign/home-view'
import type { SaturnAnswer, YearRow } from '@/lib/saturn-return'

const URL = 'https://birthchartlibrary.com/calculators/saturn-return'
const TITLE = 'Saturn Return Calculator: Find Your Exact Dates Free'
const DESC = 'Enter your birth date and see when your first, second, and third Saturn returns happen, down to the day. No birth time needed. Plus dates for every birth year from 1935 to 2015.'
const OG = 'https://birthchartlibrary.com/api/og/topic?k=saturn-return'

interface NowInfo { sign: string; until: string; born: string[] }
interface Props { texts: Record<string, string>; people: Record<string, HomePerson[]>; years: YearRow[]; nowInfo: NowInfo; built: number }

const FAQS = [
  { question: 'What is a Saturn return?', answer: 'It’s when Saturn gets back to the exact place in the zodiac it was in when you were born. Saturn takes about 29 and a half years to go around, so the first one comes at 28 or 29, the second at about 58, and the third at 87 or 88.' },
  { question: 'How long does a Saturn return last?', answer: 'It depends on what you count. The exact part is either a single day or three dates spread over most of a year. The wider stretch, while Saturn is in the same sign as in your birth chart, runs anywhere from about two years to three and a half.' },
  { question: 'Do I need my birth time?', answer: 'Not for the dates. Saturn moves slowly, so without a birth time they are usually right to within a day or two. You need the time to find out which house Saturn is in, which is the part of life astrologers connect it with.' },
  { question: 'Why do some people have three dates?', answer: 'Seen from Earth, Saturn seems to move backward for about four and a half months every year. If that happens near your birth position, Saturn crosses it going forward, again going backward, and a third time going forward.' },
  { question: 'Is a Saturn return bad?', answer: 'No. It has a hard reputation because people often make big decisions around 29, and some of those are endings. Astrologers read it as a time for deciding what you want to keep. Many people look back on it as when their life started to feel like their own.' },
]

const signDisc = (s: string) => ({ color: GROUP_COLOR[ELEMENT_OF[s]], icon: signIcon(s) })
const decade = (y: number) => Math.floor(y / 10) * 10

export default function SaturnReturnPage({ texts, people, years, nowInfo, built }: Props) {
  const [ans, setAns] = useState<{ a: SaturnAnswer; now: number } | null>(null)
  const own = useOwnSaturn()
  const out = useRef<HTMLDivElement>(null)
  const decades = [...new Set(years.map(r => decade(r.year)))]
  const nowYear = new Date(built).getUTCFullYear()
  return (
    <>
      <Head>
        <title>{`${TITLE} | Birth Chart Library`}</title>
        <meta name="description" content={DESC} />
        <link rel="canonical" href={URL} key="canonical" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content="Your first, second, and third Saturn returns from your birth date, down to the day." />
        <meta property="og:url" content={URL} />
        <meta property="og:image" key="og:image" content={OG} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Calculators', url: 'https://birthchartlibrary.com/calculators' },
        { name: 'Saturn Return Calculator', url: URL },
      ])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(toolSchema({ name: 'Saturn Return Calculator', description: DESC, url: URL, keywords: 'saturn return calculator, when is my saturn return, second saturn return, saturn return dates by birth year' })) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(FAQS)) }} />

      <main className="rdp"><div className="wrap mine srpage">
        <div className="srhero">
        <div>
        <Crumbs items={[{ label: 'Calculators', href: '/calculators' }, { label: 'Saturn return' }]} />
        <h1>Saturn return calculator</h1>
        <p className="sub">Find out when Saturn comes back to where it was when you were born. It happens around 29, 58, and 88, and all you need is your birth date.</p>
        <SaturnForm own={own} onAnswer={(a, now) => {
          setAns({ a, now })
          requestAnimationFrame(() => out.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }))
        }} />
        </div>
        {ans ? null : <SaturnWheel id="sr-hero" now={built} />}
        </div>
        <div ref={out} className="srout">{ans ? <SaturnResult key={ans.a.born} a={ans.a} now={ans.now} texts={texts} people={people} own={own} /> : null}</div>

        <section className="lsec srnowbox" id="now" style={{ ['--c' as string]: GROUP_COLOR[ELEMENT_OF[nowInfo.sign]] }}>
          <h2><Disc disc={{ color: DISC.SATURN, icon: 'saturn' }} size={40} iconSize={22} /><Disc disc={signDisc(nowInfo.sign)} size={40} iconSize={22} />Who’s having one now</h2>
          <p>Saturn is in {nowInfo.sign} until {nowInfo.until}. If you were born between these dates and have Saturn in {nowInfo.sign}, this is your time:</p>
          <ul className="srnow">
            {nowInfo.born.map((b, i) => <li key={b}><b>{['First', 'Second', 'Third'][i]} return</b><span>{b}</span></li>)}
          </ul>
          <p>Saturn steps in and out of a sign near the start and end, so check your own date if you were born close to the edges.</p>
        </section>

        <section className="lsec" id="years">
          <h2>Saturn return dates by birth year</h2>
          <p>Find your year to see the earliest and latest exact dates for anyone born in it. The calculator above gives you your own.</p>
          {decades.map(d => (
            <details key={d} className="fold" open={d === decade(nowYear - 29)}>
              <summary>
                <span className="ft"><b>Born in the {d}s</b></span>
                <span className="srcoins">{[...new Set(years.filter(r => decade(r.year) === d).flatMap(r => r.signs))].map(s => <Disc key={s} disc={signDisc(s)} size={24} iconSize={14} />)}</span>
                <svg className="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </summary>
              <div className="fb">
              <table className="srtable">
                <thead><tr><th scope="col">Born</th><th scope="col">Saturn in</th><th scope="col">First return</th><th scope="col">Second return</th></tr></thead>
                <tbody>{years.filter(r => decade(r.year) === d).map(r => (
                  <tr key={r.year} id={`born-${r.year}`}>
                    <th scope="row">{r.year}</th>
                    <td>{r.signs.map(s => <span key={s} className="srsg"><Disc disc={signDisc(s)} size={22} iconSize={13} />{s}</span>)}</td>
                    <td><span className="my">{shortMonth(r.first[0])}</span> to <span className="my">{shortMonth(r.first[1])}</span></td>
                    <td><span className="my">{shortMonth(r.second[0])}</span> to <span className="my">{shortMonth(r.second[1])}</span></td>
                  </tr>
                ))}</tbody>
              </table>
              </div>
            </details>
          ))}
        </section>

        <section className="lsec" id="questions">
          <h2>Questions people ask</h2>
          {FAQS.map(f => <Fold key={f.question} title={f.question}><p>{f.answer}</p></Fold>)}
        </section>

        <Prose id="how" title="How the dates are worked out">
          <p>We take Saturn’s position at noon (Universal Time) on your birth date, then find every moment it gets back there. The positions come from the <a className="tlink" href="https://www.astro.com/swisseph/" rel="noopener">Swiss Ephemeris</a>, the same source our birth charts use. Then we work it out again for the earliest and latest your birthday could have been anywhere in the world, which is where “give or take a day” comes from.</p>
          <p>All of that happens in your browser. The date you enter isn’t sent to us or saved. If you add a birth time and place to see your house, our server works it out once and doesn’t keep it. <Link className="tlink" href="/method">More about how we work</Link></p>
        </Prose>

        <ToolShare url={URL} name="Saturn return calculator" widget="https://birthchartlibrary.com/embed/saturn-return" height={620} />

        <NextLinks title="Read more" links={[
          { href: '/blog/saturn-return-explained', title: 'The Saturn return, explained', sub: 'The full cycle, and what each house adds' },
          { href: '/astrology-planets/saturn', title: 'Saturn', sub: 'What it stands for in a chart' },
          { href: '/learn/practice-timing', title: 'A real Saturn return, worked out', sub: 'Tom Hanks’s dates, step by step' },
          { href: '/blog/the-jupiter-return', title: 'The Jupiter return', sub: 'The friendlier one, every twelve years' },
        ]} />
        <ToolDoors skip="/calculators/saturn-return" />
      </div></main>
    </>
  )
}

// Not shown in the "They have Saturn in ... too" list on this page only (owner 12/22); the chart page stays.
const LEFT_OUT = new Set(['Michael Jackson'])

// Daily: "Who's having one now" and the reader-facing dates come from the table, never typed by hand.
export const getStaticProps: GetStaticProps<Props> = async () => {
  const [{ saturnTexts }, { peopleWhere }, { isFeaturable }, { yearRow, saturnNow }, { SIGN_NAMES }] = await Promise.all([
    import('@/lib/content/saturn-texts'), import('@/lib/redesign/people'), import('@/lib/social-blocklist'), import('@/lib/saturn-return'), import('@/lib/redesign/astro'),
  ])
  const built = Date.now(), s = saturnNow(built)
  const [texts, ...lists] = await Promise.all([
    saturnTexts(),
    ...SIGN_NAMES.map(sign => peopleWhere(`chart_data->'planets' @> $1::jsonb`, [JSON.stringify([{ planet: 'SATURN', sign }])], 12)),
  ])
  return {
    props: {
      texts,
      people: Object.fromEntries(SIGN_NAMES.map((sign, i) => [sign, lists[i].filter(p => isFeaturable(p.name) && !LEFT_OUT.has(p.name)).slice(0, 4)])),
      years: Array.from({ length: 81 }, (_, i) => yearRow(1935 + i)),
      nowInfo: { sign: s.sign, until: monthYear(s.here.to), born: s.born.map(b => `${monthYear(b.from)} to ${monthYear(b.to)}`) },
      built,
    },
    revalidate: 86400,
  }
}
