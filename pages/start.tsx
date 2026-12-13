import Head from 'next/head'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import CourseSignup from '@/components/redesign/CourseSignup'
import { LEVELS, LESSON_COUNT } from '@/lib/learn-path'
import { getSeen, clearSeen } from '@/lib/path-progress'
import { jsonLd } from '@/lib/schema'
import { DISC, ELEMENT_OF, signIcon } from '@/lib/redesign/astro'
import type { VDisc } from '@/lib/redesign/celeb-view'

// Learn's front door (owner, 11/19): the start of the beginner path. Your sign,
// your chart, the four parts, then a real person's chart.
const SIGNS: [name: string, dates: string][] = [
  ['Aries', 'Mar 21 to Apr 19'], ['Taurus', 'Apr 20 to May 20'], ['Gemini', 'May 21 to Jun 20'], ['Cancer', 'Jun 21 to Jul 22'],
  ['Leo', 'Jul 23 to Aug 22'], ['Virgo', 'Aug 23 to Sep 22'], ['Libra', 'Sep 23 to Oct 22'], ['Scorpio', 'Oct 23 to Nov 21'],
  ['Sagittarius', 'Nov 22 to Dec 21'], ['Capricorn', 'Dec 22 to Jan 19'], ['Aquarius', 'Jan 20 to Feb 18'], ['Pisces', 'Feb 19 to Mar 20'],
]

const PARTS: { href: string; title: string; sub: string; disc: VDisc }[] = [
  { href: '/astrology-planets', title: 'Planets', sub: 'What is acting: the Sun, the Moon and the rest', disc: { color: DISC.SUN, icon: 'sun' } },
  { href: '/zodiac-signs', title: 'Signs', sub: 'How it acts: the twelve styles', disc: { color: DISC.VENUS, icon: 'taurus' } },
  { href: '/astrology-houses', title: 'Houses', sub: 'Where in life it shows up', disc: { color: DISC.MOON, text: '10' } },
  { href: '/astrology-aspects', title: 'Aspects', sub: 'How two planets get along', disc: { color: DISC.NEPTUNE, icon: 'trine' } },
]

// Every live lesson in order: the path list, the progress line and the ItemList markup use it.
const LESSONS = LEVELS.flatMap(lv => lv.lessons.filter(x => !x.soon))

// An opened lesson's disc: a drawn tick, centered and in the site's round shapes (owner 12/13: the font tick in a square looked off-site).
const Tick = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4l2.6 2.6L11 4.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>

// The path as a list for search engines: what the page really is, a course of lessons in order.
const PATH_LD = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Learn to read a birth chart: the learning path',
  numberOfItems: LESSONS.length,
  itemListElement: LESSONS.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: `https://birthchartlibrary.com${x.href}` })),
}

export default function StartPage() {
  // Lessons opened in this browser (lib/path-progress.ts). Read after mount so the static page stays the same for everyone.
  const [seen, setSeen] = useState<Set<string>>(new Set())
  useEffect(() => { setSeen(getSeen()) }, [])
  const opened = LESSONS.filter(x => seen.has(x.href)).length
  const nextIdx = LESSONS.findIndex(x => !seen.has(x.href))
  const nextHref = nextIdx >= 0 ? LESSONS[nextIdx].href : null
  return (
    <>
      <Head>
        <title>Learn Astrology: Start Here | Birth Chart Library</title>
        <meta name="description" content="New to astrology? Find your sign, make your birth chart free, learn the four parts of a chart, then follow a learning path from the basics to transits and synastry." />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/start" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(PATH_LD) }} />
      <main className="rdp"><div className="lrn steps">
        <LearnHero kicker="Start here" title="Learn to read a birth chart">
          <p>A birth chart is the sky at one moment, seen from one place. Four steps and you can read one. Then the <a href="#path">learning path</a> takes it from there.</p>
        </LearnHero>

        <section className="lsec">
          <p className="stepn">Step 1</p>
          <h2>Find your sign</h2>
          <p>The sign you already know is your Sun sign. Pick yours.</p>
          <div className="signgrid">
            {SIGNS.map(([s, dates]) => (
              <Link key={s} className="signtile" href={`/zodiac-signs/${s.toLowerCase()}`}>
                <span className={`el-${ELEMENT_OF[s]}`}><Icon name={signIcon(s)} size={22} /></span>
                <span>{s}<small>{dates}</small></span>
              </Link>
            ))}
          </div>
          <p className="disclose">The day the Sun changes sign moves a little from year to year. Born on an edge? Your chart settles it.</p>
        </section>

        <section className="lsec">
          <p className="stepn">Step 2</p>
          <h2>Make your chart</h2>
          <p>Your Sun is one of three signs to know first. The Moon is how you feel, and the rising sign is how you come across. Enter your birth date, time and place to see all three, and everything after them.</p>
          <div className="btnrow">
            <Link className="btn" href="/birth-chart?ref=start">Make your chart</Link>
            <span className="disclose">Free. No account needed.</span>
          </div>
        </section>

        <section className="lsec doors">
          <p className="stepn">Step 3</p>
          <h2>Learn the four parts</h2>
          <p>Every line in a chart is one planet, in one sign, in one house. Aspects say how two planets meet.</p>
          <div className="dgrid">
            {PARTS.map(d => (
              <Link key={d.href} href={d.href} className="door">
                <Disc disc={d.disc} size={44} iconSize={24} />
                <span><b>{d.title}</b><small>{d.sub}</small></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="lsec">
          <p className="stepn">Step 4</p>
          <h2>Read a real person’s chart</h2>
          <p>Pick someone you know well. It is easier to see what a placement means when you already know the person.</p>
          <div className="btnrow">
            <Link className="btn" href="/celebrity-birth-charts">Browse the library</Link>
            <Link className="tlink" href="/celebrity-match">Find your celebrity twins</Link>
          </div>
        </section>

        <section className="lsec" id="path">
          <h2>The learning path</h2>
          <p>{LESSON_COUNT} lessons in four levels, from your first chart to timing and relationships. Each lesson ends with a link to the next one.</p>
          {opened > 0 ? (
            <p className="progress">
              You have opened {opened} of {LESSONS.length} lessons in this browser.
              {nextIdx >= 0 ? <> <Link href={LESSONS[nextIdx].href}>Continue with lesson {nextIdx + 1}: {LESSONS[nextIdx].title}</Link>.</> : <> That&apos;s all of them.</>}
              {' '}<button type="button" className="tlink" onClick={() => { clearSeen(); setSeen(new Set()) }}>Start over</button>
            </p>
          ) : null}
          <CourseSignup total={LESSON_COUNT} where="start" />
          {(() => {
            let n = 0
            return LEVELS.map((lv, li) => (
              <div key={lv.name} className="pathlv">
                <h3>Level {li + 1}: {lv.name}{(() => { const live = lv.lessons.filter(x => !x.soon); const o = live.filter(x => seen.has(x.href)).length; return o > 0 ? <small className="lvcount">{o} of {live.length} opened</small> : null })()}</h3>
                <p className="lede">{lv.blurb}</p>
                <ol className="pathlist">
                  {lv.lessons.map(x => x.soon ? (
                    <li key={x.href} className="soon"><span><span className="no" aria-hidden="true" /><span><b>{x.title}</b><small>Coming soon</small></span></span></li>
                  ) : (
                    <li key={x.href} className={seen.has(x.href) ? 'seen' : x.href === nextHref ? 'next' : undefined}><Link href={x.href}><span className="no">{seen.has(x.href) ? (++n, <><Tick /><span className="sr-only">Opened: </span></>) : ++n}</span><span className="tx"><b>{x.title}</b><small>{x.sub}</small></span>{x.href === nextHref ? <span className="nextpill">{opened > 0 ? 'Next' : 'Start here'}</span> : null}</Link></li>
                  ))}
                </ol>
              </div>
            ))
          })()}
        </section>

        <NextLinks title="Also on the site" links={[
          { href: '/compatibility', title: 'Sign compatibility', sub: 'How two signs get along' },
          { href: '/chinese-zodiac', title: 'Chinese zodiac', sub: 'Your animal and element' },
          { href: '/sky', title: 'The sky now', sub: 'Where the planets are today, and what comes next' },
          { href: '/glossary', title: 'Glossary', sub: 'Every term in plain words' },
          { href: '/reading-room', title: 'The reading room', sub: 'Astrology books worth owning' },
          { href: '/method', title: 'How charts are made', sub: 'Where the numbers come from' },
        ]} />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
