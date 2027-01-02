import Head from 'next/head'
import Link from 'next/link'
import { Fold } from '@/components/redesign/Learn'
import Course from '@/components/redesign/Course'
import { COURSE } from '@/lib/course-steps'
import { TOPICS } from '@/lib/start-page'
import { jsonLd } from '@/lib/schema'

// Learn's front door (owner 1/1/2027): the course and its twelve cards (components/redesign/Course.tsx), then every other
// teaching page by topic, folded (lib/start-page.ts). Lesson pages link to /start#path, the twelve cards.
const PAGES = [...COURSE.map(l => ({ href: l.href, title: l.title })), ...TOPICS.flatMap(t => t.pages)]

// The page as a list for search engines, in the order it's shown.
const PATH_LD = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Learn to read a birth chart',
  numberOfItems: PAGES.length,
  itemListElement: PAGES.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.title, url: `https://birthchartlibrary.com${x.href}` })),
}

export default function StartPage() {
  return (
    <>
      <Head>
        <title>Learn Astrology: Start Here | Birth Chart Library</title>
        <meta name="description" content="New to astrology? Learn to read your own birth chart in short, free lessons, starting with the Sun, the Moon, and the rising sign. No account needed." />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/start" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(PATH_LD) }} />
      <main className="rdp"><div className="lrn stpage">
        <Course />
        <section className="lsec" id="topics">
          <h2>Look something up</h2>
          {TOPICS.map(t => (
            <Fold key={t.title} title={t.title} sub={t.sub} disc={t.disc}>
              <ul className="stlist">{t.pages.map(p => <li key={p.href}><Link href={p.href}><b>{p.title}</b><small>{p.sub}</small></Link></li>)}</ul>
            </Fold>
          ))}
        </section>
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
