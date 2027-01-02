import type { GetStaticProps } from 'next'
import Head from 'next/head'
import { OG_HOME } from '@/lib/share/og-url'
import { websiteSchema, organizationSchema, jsonLd } from '@/lib/schema'
import RedesignHome, { type HomeProps } from '@/components/redesign/HomePage'
import { query } from '@/lib/db'
import { QUALITY_BIO_SQL } from '@/lib/celebrities'
import { openLibraryCharts } from '@/lib/library-charts'
import { librarySize } from '@/lib/count-label'
import { COURSE_COUNT } from '@/lib/learn-path'

export const getStaticProps: GetStaticProps<HomeProps> = async () => {
  const { buildHomeView, moonLines } = await import('@/lib/redesign/home-view')
  const [view, lines, open, [{ n }]] = await Promise.all([
    buildHomeView(new Date()),
    moonLines(),
    openLibraryCharts(),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM celebrities WHERE ${QUALITY_BIO_SQL}`),
  ])
  // Said only while the full list is open (the same rule as the library page).
  const charts = open > 1000 ? librarySize(open + n) : null
  return {
    props: JSON.parse(JSON.stringify({ cotd: view.cotd, charts, moonLines: lines, lessons: COURSE_COUNT })),
    revalidate: 3600, // hourly, so the Eastern date turns over near midnight
  }
}

export default function Index(props: HomeProps) {
  return (
    <>
      <Head>
        <title>Birth Chart Library: celebrity birth charts, read plainly</title>
        <meta name="description" content="Real people's birth charts with sourced birth times, explained in plain words. Find anyone, see today's sky, then make your own chart free." />
        <meta property="og:title" content="Birth Chart Library" />
        <meta property="og:description" content="Real people's charts, read plainly. Then yours." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://birthchartlibrary.com" />
        <meta property="og:site_name" content="Birth Chart Library" />
        <meta property="og:image" key="og:image" content={OG_HOME} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={OG_HOME} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(websiteSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationSchema()) }} />
      <main className="rdp"><RedesignHome {...props} /></main>
    </>
  )
}

