import { ogTopic } from '@/lib/share/og-url'
import Head from 'next/head'
import Link from 'next/link'
import { GetStaticProps } from 'next'
import { useTabState } from '@/lib/use-tab-state'
import { query } from '@/lib/db'
import { NOINDEX_BLOG_SQL } from '@/lib/thin-pages'
import { BLOG_NOT_MOVED_SQL } from '@/lib/blog-moved'
import { COURSE_COUNT, courseAt, lessonAt } from '@/lib/learn-path'
import { LearnHero } from '@/components/redesign/Learn'

// Categories in the order the learning path runs (docs/site/2-topic-homes.md).
// DB categories are stored with any casing; compared lowercased.
const GROUPS: { key: string; name: string; blurb: string }[] = [
  { key: 'basics', name: 'Basics', blurb: 'What a chart is, the signs, the elements and modes, and how to use astrology without letting it decide for you.' },
  { key: 'going deeper', name: 'Going deeper', blurb: 'Dignity, retrogrades, the nodes, Chiron and the extra points, for when the basics feel familiar.' },
  { key: 'timing', name: 'Timing', blurb: 'Transits, returns, progressions and the slow cycles, read against your own chart.' },
  { key: 'relationships', name: 'Relationships', blurb: 'Two charts side by side: synastry, composite charts and the 7th house.' },
  { key: 'sky calendar', name: 'Sky calendar', blurb: 'Dated posts on the sky itself: sign seasons, retrogrades and eclipses.' },
  { key: 'everyday', name: 'Everyday', blurb: 'Using a chart for reflection, decisions, rest and fresh starts.' },
]
const ORDER = new Map(GROUPS.map((g, i) => [g.key, i]))

interface Article {
  slug: string
  title: string
  description: string
  publishDate: string
  category: string
  readTime: string
  lesson: number | null
  order: number
}

interface Props {
  articles: Article[]
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const today = new Date().toISOString().split('T')[0]
  const dbArticles = await query<{ slug: string; title: string; description: string; publish_date: string; category: string; read_time: string }>(
    `SELECT slug, title, description, publish_date, category, read_time
     FROM blog_articles
     WHERE published = true AND publish_date <= $1 AND ${NOINDEX_BLOG_SQL} AND ${BLOG_NOT_MOVED_SQL}
     ORDER BY publish_date DESC`,
    [today]
  )
  const articles = dbArticles.map(a => ({
    slug: a.slug,
    title: a.title,
    description: a.description,
    publishDate: a.publish_date.split('T')[0].split(' ')[0],
    category: (a.category || '').toLowerCase().trim(),
    readTime: a.read_time,
    lesson: courseAt(`/blog/${a.slug}`)?.n ?? null,
    order: lessonAt(`/blog/${a.slug}`)?.n ?? 999,
  }))
  // Teaching pages first, in the order of lib/learn-path.ts; then the rest, newest first (the query order).
  articles.sort((a, b) => a.order - b.order)
  return { props: { articles }, revalidate: 86400 }
}

function Row({ a }: { a: Article }) {
  return (
    <li>
      <Link href={`/blog/${a.slug}`}>
        <span className="rt"><b>{a.title}</b><small>{a.description}</small></span>
        <span className="rs"><em>{a.lesson ? `Lesson ${a.lesson}` : a.readTime}</em></span>
      </Link>
    </li>
  )
}

export default function BlogPage({ articles }: Props) {
  const [active, setActive] = useTabState<string>('blog', 'all', v => v === 'all' || articles.some(a => a.category === v))
  // Any category not in GROUPS (a new one added in the DB) still shows, after the known ones.
  const keys = [...GROUPS.map(g => g.key), ...Array.from(new Set(articles.map(a => a.category))).filter(c => !ORDER.has(c)).sort()]
  const groups = keys
    .map(k => ({ key: k, meta: GROUPS.find(g => g.key === k), posts: articles.filter(a => a.category === k) }))
    .filter(g => g.posts.length > 0)
  const name = (k: string) => GROUPS.find(g => g.key === k)?.name ?? (k.charAt(0).toUpperCase() + k.slice(1))
  const shown = active === 'all' ? groups : groups.filter(g => g.key === active)

  return (
    <>
      <Head>
        <title>Astrology Articles and Guides | Birth Chart Library</title>
        <meta name="description" content="Astrology articles by topic: the basics, dignity and retrogrades, timing, relationships, the sky calendar, and using a chart day to day." />
        <meta property="og:image" key="og:image" content={ogTopic('blog')} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <main className="rdp"><div className="lrn">
        <LearnHero title="Articles">
          <p>Longer reads, one topic each. The ones marked with a lesson number go with our course, {COURSE_COUNT} short lessons on reading your own chart.</p>
          <p><Link href="/start#path">New to astrology? Start the course</Link></p>
        </LearnHero>
        <div className="chips filt" role="group" aria-label="Filter by topic">
          <button type="button" className="chip" aria-pressed={active === 'all'} onClick={() => setActive('all')}>All <small>{articles.length}</small></button>
          {groups.map(g => (
            <button key={g.key} type="button" className="chip" aria-pressed={active === g.key} onClick={() => setActive(g.key)}>
              {name(g.key)} <small>{g.posts.length}</small>
            </button>
          ))}
        </div>
        {shown.map(g => (
          <section key={g.key} className="lsec" id={g.key.replace(/\s+/g, '-')}>
            <h2>{name(g.key)}</h2>
            {g.meta ? <p>{g.meta.blurb}</p> : null}
            <ul className="rank">
              {g.posts.map(a => <Row key={a.slug} a={a} />)}
            </ul>
          </section>
        ))}
      </div></main>
    </>
  )
}
