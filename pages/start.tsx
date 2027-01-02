import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { NextLinks } from '@/components/redesign/Learn'
import Course from '@/components/redesign/Course'
import CourseSignup from '@/components/redesign/CourseSignup'
import { LEVELS, LESSON_COUNT } from '@/lib/learn-path'
import { getSeen, clearSeen } from '@/lib/path-progress'
import { jsonLd } from '@/lib/schema'

// Learn's front door (owner 1/1/2027): the course (components/redesign/Course.tsx), then the full library of lessons, folded.
// Every lesson page links to /start#path, which opens the library.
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
  const library = useRef<HTMLDetailsElement>(null), { asPath } = useRouter()
  useEffect(() => {
    if (!asPath.endsWith('#path') || !library.current) return
    library.current.open = true
    library.current.scrollIntoView()
  }, [asPath])
  const opened = LESSONS.filter(x => seen.has(x.href)).length
  const nextIdx = LESSONS.findIndex(x => !seen.has(x.href))
  const nextHref = nextIdx >= 0 ? LESSONS[nextIdx].href : null
  return (
    <>
      <Head>
        <title>Learn Astrology: Start Here | Birth Chart Library</title>
        <meta name="description" content="New to astrology? Learn to read your own birth chart in short, free lessons, starting with the Sun, the Moon, and the rising sign. No account needed." />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/start" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(PATH_LD) }} />
      <main className="rdp"><div className="lrn">
        <Course />

        <details className="crlib" id="path" ref={library}>
          <summary><span>The full library<small>All {LESSON_COUNT} lessons, for going deeper</small></span></summary>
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
        <NextLinks title="Also on the site" links={[
          { href: '/compatibility', title: 'Sign compatibility', sub: 'How two signs get along' },
          { href: '/chinese-zodiac', title: 'Chinese zodiac', sub: 'Your animal and element' },
          { href: '/sky', title: 'The sky now', sub: 'Where the planets are today, and what comes next' },
          { href: '/glossary', title: 'Glossary', sub: 'Every term in plain words' },
          { href: '/reading-room', title: 'The reading room', sub: 'Astrology books worth owning' },
          { href: '/method', title: 'How charts are made', sub: 'Where the numbers come from' },
        ]} />
        </details>
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
