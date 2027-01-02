import { useEffect } from 'react'
import { ogTopic } from '@/lib/share/og-url'
import Head from 'next/head'
import Link from 'next/link'
import { GetStaticProps } from 'next'
import { useTabState } from '@/lib/use-tab-state'
import { query } from '@/lib/db'
import { NOINDEX_BLOG_SQL } from '@/lib/thin-pages'
import { BLOG_NOT_MOVED_SQL } from '@/lib/blog-moved'
import { COURSE_COUNT, courseAt, lessonAt } from '@/lib/learn-path'
import { TOPICS, nowRows, splitTitle, type NowRow } from '@/lib/articles-list'
import { buildSkyNow } from '@/lib/redesign/sky-now'
import { Fold, LearnHero } from '@/components/redesign/Learn'

// The articles list (owner 1/2/2027): one card for the course, what the sky is doing, then every other article by topic, folded.
// The pages that go with a course lesson are left to the course. Every link is in the HTML, open or not.
interface Article { slug: string; title: string; sub: string; category: string }
interface Props { articles: Article[]; now: NowRow[] }

export const getStaticProps: GetStaticProps<Props> = async () => {
  const today = new Date().toISOString().split('T')[0]
  const rows = await query<{ slug: string; title: string; category: string }>(
    `SELECT slug, title, category
     FROM blog_articles
     WHERE published = true AND publish_date <= $1 AND ${NOINDEX_BLOG_SQL} AND ${BLOG_NOT_MOVED_SQL}
     ORDER BY publish_date DESC`,
    [today]
  )
  const place = (slug: string) => lessonAt(`/blog/${slug}`)?.n ?? 999
  const articles = rows
    .filter(a => !courseAt(`/blog/${a.slug}`))
    .map(a => ({ slug: a.slug, ...splitTitle(a.title), category: (a.category || '').toLowerCase().trim() }))
    // Teaching pages first, in the order of lib/learn-path.ts; then the rest, newest first (the query order).
    .sort((a, b) => place(a.slug) - place(b.slug))
  return { props: { articles, now: nowRows(await buildSkyNow(new Date(), 100), rows) }, revalidate: 21600 }
}

const idOf = (key: string) => key.replace(/\s+/g, '-')

export default function BlogPage({ articles, now }: Props) {
  // Topics stay open when the reader comes back from an article.
  const [open, setOpen] = useTabState<string[]>('articles', [], v => Array.isArray(v))
  // Any category not in TOPICS (a new one added in the DB) still shows, after the known ones.
  const extra = Array.from(new Set(articles.map(a => a.category))).filter(c => c && !TOPICS.some(t => t.key === c)).sort()
  const topics = [...TOPICS, ...extra.map(key => ({ key, name: key.charAt(0).toUpperCase() + key.slice(1), sub: undefined, disc: undefined }))]
    .map(t => ({ ...t, posts: articles.filter(a => a.category === t.key) }))
    .filter(t => t.posts.length > 0)

  // /blog#sky-calendar opens that topic.
  useEffect(() => {
    const box = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null
    const fold = box?.querySelector('details')
    if (fold) { fold.open = true; box!.scrollIntoView() }
  }, [])

  return (
    <>
      <Head>
        <title>Astrology Articles and Guides | Birth Chart Library</title>
        <meta name="description" content="Astrology articles by topic: the basics, dignity and retrogrades, timing, relationships, the sky calendar, and using a chart day to day." />
        <meta property="og:image" key="og:image" content={ogTopic('blog')} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <main className="rdp"><div className="lrn stpage">
        <LearnHero title="Articles" />
        <div className="invite top">
          <div>
            <h2>New to astrology?</h2>
            <p>Learn to read your own chart in {COURSE_COUNT} short lessons.</p>
          </div>
          <Link href="/start" className="btn">Start the course</Link>
        </div>
        {now.length ? (
          <section className="lsec">
            <h2>In the sky</h2>
            <ul className="rank">
              {now.map(r => <li key={r.title}><Link href={r.href}><span className="rt"><b>{r.title}</b><small>{r.sub}</small></span></Link></li>)}
            </ul>
          </section>
        ) : null}
        <section className="lsec artopics">
          <h2>By topic</h2>
          {topics.map(t => (
            <div key={t.key} id={idOf(t.key)}>
              <Fold title={t.name} sub={t.sub} disc={t.disc} open={open.includes(t.key)}
                onToggle={on => { if (on !== open.includes(t.key)) setOpen(on ? [...open, t.key] : open.filter(k => k !== t.key)) }}>
                <ul className="stlist">
                  {t.posts.map(a => <li key={a.slug}><Link href={`/blog/${a.slug}`}><b>{a.title}</b>{a.sub ? <small>{a.sub}</small> : null}</Link></li>)}
                </ul>
              </Fold>
            </div>
          ))}
        </section>
      </div></main>
    </>
  )
}
