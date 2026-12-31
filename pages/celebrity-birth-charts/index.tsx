import Head from 'next/head'
import { useRouter } from 'next/router'
import { GetStaticProps } from 'next'
import { itemListSchema, jsonLd } from '@/lib/schema'
import { getFeaturedCelebrities, type FeaturedCeleb } from '@/lib/celebrities'
import { type PhotoCredit as PhotoCreditData } from '@/lib/photo-credit'
import { query } from '@/lib/db'
import { QUALITY_BIO_SQL } from '@/lib/celebrities'
import { libraryBoxCounts, libraryBoxFaces, openLibraryCharts } from '@/lib/library-charts'
import { LIBRARY_BOXES } from '@/lib/library-boxes'
import { roundedCount } from '@/lib/count-label'
import LibraryPage, { type LibraryView } from '@/components/redesign/LibraryPage'

interface SpotlightPlanet {
  planet: string
  sign: string
  signDegree: number
  house: number
  retrograde: boolean
}

interface SpotlightData {
  name: string
  slug: string
  birth_date: string
  birth_city: string
  category: string | null
  image_url: string | null
  image_proxy: string | null
  photo_credit: PhotoCreditData | null
  bio: string
  ascendantSign: string
  planets: SpotlightPlanet[]
  planetInfos: Record<string, { name: string; symbol: string }>
  topInterpretations: { planet: string; sign: string; house: number; symbol: string; planetName: string; text: string }[]
  sunSign: string | null
  moonSign: string | null
  risingSign: string | null
  permalinkDate: string
  hasBirthTime: boolean
  // True when this is the day-of-year fallback pick rather than someone
  // actually born on this date — /celebrity-spotlight/[date].tsx does its
  // own independent same-day query with no fallback, so permalinking to
  // it here would show a different (or empty) result. Hide the link.
  isFallback: boolean
}

interface Props {
  spotlight: SpotlightData | null
  featuredCelebs: FeaturedCeleb[]
  library: LibraryView
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const now = new Date()
  // Stage 'library': search, shelves, Sun signs, birthdays this week, most read.
  const { buildHomeView } = await import('@/lib/redesign/home-view')
  const [home, featuredCelebs, [{ n }], charts] = await Promise.all([
    buildHomeView(now),
    getFeaturedCelebrities(),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM celebrities WHERE ${QUALITY_BIO_SQL}`),
    openLibraryCharts(),
  ])
  // The boxes: how many people, and three faces each. A box without written profiles shows initials.
  const [counts, names, profiles] = await Promise.all([
    libraryBoxCounts(), libraryBoxFaces(LIBRARY_BOXES.map(b => b.key)),
    query<{ name: string; slug: string; category: string }>(`SELECT name, slug, category FROM celebrities WHERE ${QUALITY_BIO_SQL} AND category IS NOT NULL ORDER BY (metadata->>'monthly_views')::int DESC NULLS LAST, name`),
  ])
  const boxes: LibraryView['boxes'] = {}
  for (const b of LIBRARY_BOXES) {
    if (!counts?.[b.key]) continue
    const written = b.isNew ? [] : profiles.filter(p => p.category.toLowerCase().includes(b.key))
    const shelf = home.shelves.find(s => s.href.endsWith(`/${b.key}`))
    const faces = shelf?.faces ?? written.slice(0, 3).map(p => ({ name: p.name, slug: p.slug }))
    boxes[b.key] = { count: counts[b.key] + written.length, faces: faces.length ? faces : (names[b.key] ?? []).map(name => ({ name })) }
  }
  const library: LibraryView = { total: n, charts, boxes, shelves: home.shelves, week: home.weekAll, weekLabel: home.weekLabel, popular: featuredCelebs }
  return { props: JSON.parse(JSON.stringify({ spotlight: null, featuredCelebs, library })), revalidate: counts ? 21600 : 60 }
}

export default function CelebrityPage({ spotlight, featuredCelebs, library }: Props) {
  const router = useRouter()
  const hasFilters = Object.keys(router.query).length > 0
  const count = roundedCount(library.total)
  const title = `Celebrity Birth Charts: ${count} Researched Natal Charts`
  const description = `Browse ${count} researched celebrity birth charts, each with a written reading and its birth-time source: Sun, Moon & Rising signs and every placement, for actors, musicians, athletes and more.`

  const head = (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/celebrity-birth-charts" />
        {hasFilters && <meta name="robots" content="noindex, follow" />}
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemListSchema(featuredCelebs.map(c => ({ name: c.name, url: `https://birthchartlibrary.com/celebrity-birth-charts/${c.slug}` })))) }} />
    </>
  )
  return <>{head}<main className="rdp"><LibraryPage view={library} /></main></>
}
