import type { GetStaticProps, InferGetStaticPropsType } from 'next'
import Head from 'next/head'
import { OG_HOME } from '@/lib/share/og-url'
import { websiteSchema, organizationSchema, jsonLd } from '@/lib/schema'
import RedesignHome from '@/components/redesign/HomePage'
import type { HomeView } from '@/lib/redesign/home-view'

interface HomeProps {
  homeView: HomeView
}

export const getStaticProps: GetStaticProps<HomeProps> = async () => {
  const now = new Date()
  // Redesign home (Issue 17): the app screen replaces the old hero wheel and sections.
  const { buildHomeView } = await import('@/lib/redesign/home-view')
  const homeView = await buildHomeView(now)
  return {
    props: JSON.parse(JSON.stringify({ homeView })),
    revalidate: 3600, // hourly, so the Eastern date turns over near midnight
  }
}

export default function Index(props: InferGetStaticPropsType<typeof getStaticProps>) {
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
      <main className="rdp"><RedesignHome view={props.homeView} /></main>
    </>
  )
}

