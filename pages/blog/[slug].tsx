import { ogBlog } from '@/lib/share/og-url'
import type { ComponentProps, ComponentType } from 'react'
import type Ring from '@/components/redesign/SignRing'
import type Life from '@/components/redesign/LifeRing'
import { JUPITER, OPPOSITION } from '@/lib/life-cycle'
import Head from 'next/head'
import dynamic from 'next/dynamic'
import { GetStaticPaths, GetStaticProps } from 'next'
import { query, queryOne } from '@/lib/db'
import { getListableCelebrities } from '@/lib/celebrities'
import { autoLinkContent, newAutoLinkState } from '@/lib/blog/auto-link'
import { lessonAt } from '@/lib/learn-path'
import { decorate, isDecorated } from '@/lib/blog/lesson-decor'
import { articleSchema, jsonLd } from '@/lib/schema'
import BlogCTA from '@/components/BlogCTA'
import { isNoindexBlogSlug } from '@/lib/thin-pages'
import { BLOG_MOVED, BLOG_NOT_MOVED_SQL } from '@/lib/blog-moved'
import { LearnHero, NextLinks, RealCharts, LessonNav } from '@/components/redesign/Learn'
import { longDate } from '@/lib/reviewed'

// Lessons with a moving picture, between the title and the text. Each is its own download, so other articles don't carry it.
const SignRing = dynamic<ComponentProps<typeof Ring>>(() => import('@/components/redesign/SignRing'))
const madeOf = (element: number, name: string) => function ElementRing() {
  return <SignRing element={element} say={`Three signs are made of ${name}. Pick how it moves, or tap one of the three.`} />
}
const LifeRing = dynamic<ComponentProps<typeof Life>>(() => import('@/components/redesign/LifeRing'))
function JupiterRing() { return <LifeRing cycle={JUPITER} /> }
function OppositionRing() { return <LifeRing cycle={OPPOSITION} /> }
const PICTURES: Record<string, ComponentType> = {
  'what-is-a-birth-chart': dynamic(() => import('@/components/redesign/BirthSky')),
  'birth-chart-vs-horoscope': dynamic(() => import('@/components/redesign/ChartOrHoroscope')),
  'the-big-three-astrology-sun-moon-rising': dynamic(() => import('@/components/redesign/DaySky')),
  'mercury-retrograde-meaning': dynamic(() => import('@/components/redesign/RetroSky')),
  'retrograde-planet-in-birth-chart': dynamic(() => import('@/components/redesign/PassingSky')),
  'outer-planets-uranus-neptune-pluto': dynamic(() => import('@/components/redesign/OuterSigns')),
  'north-node-astrology-meaning': dynamic(() => import('@/components/redesign/NodeFinder')),
  'saturn-return-explained': dynamic(() => import('@/components/redesign/LifeRing')),
  'the-jupiter-return': JupiterRing,
  'the-saturn-opposition': OppositionRing,
  'your-progressed-moon': dynamic(() => import('@/components/redesign/MoonChapters')),
  'how-to-read-transits': dynamic(() => import('@/components/redesign/TransitRing')),
  'progressed-chart-explained': dynamic(() => import('@/components/redesign/ProgressedRing')),
  'what-is-a-solar-return': dynamic(() => import('@/components/redesign/ReturnHouses')),
  'synastry-relationship-astrology': dynamic(() => import('@/components/redesign/TwoCharts')),
  'composite-chart-explained': dynamic(() => import('@/components/redesign/HalfwayChart')),
  'moon-phases-meaning': dynamic(() => import('@/components/redesign/MoonPhases')),
  'eclipse-season-what-eclipses-mean': dynamic(() => import('@/components/redesign/EclipseYear')),
  'tropical-vs-sidereal-astrology': dynamic(() => import('@/components/redesign/TwoZodiacs')),
  'planetary-dignity-rulership-exaltation': dynamic(() => import('@/components/redesign/DignityRing')),
  'part-of-fortune-where-you-thrive': dynamic(() => import('@/components/redesign/FortuneSteps')),
  'the-vertex-fated-encounters': dynamic(() => import('@/components/redesign/VertexFinder')),
  'lilith-in-your-birth-chart': dynamic(() => import('@/components/redesign/LilithFinder')),
  'finding-your-dominant-planet': dynamic(() => import('@/components/redesign/DominantTally')),
  'stellium-meaning-astrology': dynamic(() => import('@/components/redesign/StelliumStack')),
  'intercepted-signs-in-birth-chart': dynamic(() => import('@/components/redesign/SkippedSigns')),
  'what-to-do-without-birth-time': dynamic(() => import('@/components/redesign/NoTime')),
  'fire-signs-aries-leo-sagittarius': madeOf(0, 'fire'),
  'earth-signs-taurus-virgo-capricorn': madeOf(1, 'earth'),
  'air-signs-gemini-libra-aquarius': madeOf(2, 'air'),
  'water-signs-cancer-scorpio-pisces': madeOf(3, 'water'),
  'cardinal-fixed-mutable-modalities': function ModeRing() {
    return <SignRing lead="mode" say="Pick how it moves, and four signs light up. Then pick what it&rsquo;s made of, or tap any sign." />
  },
}

interface RelatedPost {
  title: string
  slug: string
  category: string
  read_time: string
}

interface Props {
  title: string
  content: string
  category: string
  readTime: string
  publishDate: string
  updatedDate: string | null
  isHtml: boolean
  description: string
  slug: string
  celebLinks: Record<string, string>
  related: RelatedPost[]
}

export const getStaticPaths: GetStaticPaths = async () => {
  return { paths: [], fallback: 'blocking' }
}

// Older articles consolidated into a single longer replacement — 2026-08-08
// duplicate cleanup, see docs/blog-content-library.md "Known duplicates".
// 301s preserve any accrued link value instead of 404ing these URLs.
const CONSOLIDATED_REDIRECTS: Record<string, string> = {
  'the-big-three-explained': 'the-big-three-astrology-sun-moon-rising',
  'north-node-souls-growth-direction': 'north-node-astrology-meaning',
  'what-is-a-stellium': 'stellium-meaning-astrology',
  'chiron-in-your-birth-chart': 'chiron-in-astrology',
  'what-is-mercury-retrograde': 'mercury-retrograde-meaning',
}

export const getStaticProps: GetStaticProps<Props> = async (context) => {
  const slug = context.params?.slug as string

  // next.config.ts sends these first; this covers a direct render.
  if (BLOG_MOVED[slug]) return { redirect: { destination: BLOG_MOVED[slug], permanent: true } }

  if (CONSOLIDATED_REDIRECTS[slug]) {
    return {
      redirect: {
        destination: `/blog/${CONSOLIDATED_REDIRECTS[slug]}`,
        permanent: true,
      },
    }
  }

  const today = new Date().toISOString().split('T')[0]
  try {
    const article = await queryOne<{ title: string; description: string; content: string; category: string; read_time: string; publish_date: string; updated_at: string | Date | null }>(
      `SELECT title, description, content, category, read_time, publish_date, updated_at
       FROM blog_articles
       WHERE slug = $1 AND published = true AND publish_date <= $2`,
      [slug, today]
    )

    // revalidate matters: without it, a scheduled post opened before its date stays a saved 404 until the next deploy.
    if (!article) return { notFound: true, revalidate: 60 }

    // LOCAL PREVIEW: a rewritten lesson waiting for the owner's yes shows on localhost only. The live text is the database's.
    if (process.env.NODE_ENV === 'development') {
      const { existsSync, readFileSync } = await import('fs')
      const draft = `drafts/blog/lessons/${slug}.html`
      if (/^[a-z0-9-]+$/.test(slug) && existsSync(draft)) article.content = readFileSync(draft, 'utf8')
    }

    const isHtml = /<[a-z][\s\S]*>/i.test(article.content)

    const [celebRows, related] = await Promise.all([
      getListableCelebrities<{ name: string; slug: string }>({
        columns: 'name, slug',
        where: "name LIKE '% %'",
        orderBy: 'name',
        limit: 300,
        browse: true,
      }),
      query<RelatedPost>(
        `SELECT title, slug, category, read_time FROM blog_articles
         WHERE published = true AND publish_date <= $1 AND slug != $2 AND category = $3 AND slug != ALL($4::text[]) AND ${BLOG_NOT_MOVED_SQL}
         ORDER BY publish_date DESC LIMIT 3`,
        [today, slug, article.category, lessonAt(`/blog/${slug}`) ? ['birth-chart-for-beginners'] : []]   // a lesson never points back to a second first lesson
      ),
    ])

    const celebLinks: Record<string, string> = {}
    for (const c of celebRows) {
      celebLinks[c.name] = `/celebrity-birth-charts/${c.slug}`
    }

    return {
      props: {
        title: article.title,
        content: article.content,
        category: article.category,
        readTime: article.read_time,
        publishDate: article.publish_date.split('T')[0].split(' ')[0],
        // Shown as "Updated" only when the text changed after publishing (owner 12/7).
        updatedDate: article.updated_at ? new Date(article.updated_at).toISOString().slice(0, 10) : null,
        isHtml,
        description: article.description,
        slug,
        celebLinks,
        related,
      },
      revalidate: 604800,
    }
  } catch (err) {
    console.error('[blog/slug] getStaticProps error:', err)
    return { notFound: true, revalidate: 60 }
  }
}

export default function ArticlePage({ title, content, category, readTime, publishDate, updatedDate, isHtml, description, slug, celebLinks, related }: Props) {
  const Picture = PICTURES[slug]
  const showUpdated = !!updatedDate && updatedDate > publishDate
  const dateStr = new Date(publishDate + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" key="canonical" href={`https://birthchartlibrary.com/blog/${slug}`} />
        {isNoindexBlogSlug(slug) && <meta name="robots" content="noindex,follow" />}
        <meta property="og:image" key="og:image" content={ogBlog(slug)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema({ title, description, publishDate, modifiedDate: showUpdated ? updatedDate! : undefined, slug, category })) }} />
      <main className="rdp"><div className={Picture || isDecorated(slug) ? 'lrn aspage' : 'lrn'}>
        <LearnHero crumbs={[{ label: 'Articles', href: '/blog' }, { label: category }]} title={title}>
          <p className="meta">{dateStr}{', '}<span className="nb">{showUpdated ? `updated ${longDate(updatedDate!)}, ` : ''}{readTime}</span></p>
        </LearnHero>
        {Picture ? <Picture /> : null}
        {isHtml ? (
          <article className="art" dangerouslySetInnerHTML={{ __html: decorate(slug, autoLinkContent(content, [title, `/blog/${slug}`], celebLinks)) }} />
        ) : (
          <article className="art">
            {(() => {
              const linkState = newAutoLinkState()
              return content.replace(/\r\n/g, '\n').split('\n\n').filter((p: string) => p.trim()).map((paragraph: string, i: number) => (
                <p key={i} dangerouslySetInnerHTML={{ __html: autoLinkContent(paragraph.trim(), [title, `/blog/${slug}`], celebLinks, linkState) }} />
              ))
            })()}
          </article>
        )}
        <LessonNav />
        <RealCharts path={`/blog/${slug}`} go={slug !== 'synastry-relationship-astrology'} />{/* that lesson has its button after the steps */}
        {slug === 'eclipse-season-what-eclipses-mean' ? null : <BlogCTA slug={slug} rd />}{/* that lesson ends on its own chart button */}
        <NextLinks title={`More in ${category}`} links={related.map(r => ({ href: `/blog/${r.slug}`, title: r.title, sub: r.read_time }))} />
      </div></main>
    </>
  )
}
