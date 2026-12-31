import Head from 'next/head'
import type { GetStaticProps } from 'next'
import MethodContent from '@/components/MethodContent'
import { getChartCoverage, type ChartCoverage } from '@/lib/celebrities'
import { openLibraryRatings } from '@/lib/library-charts'

const TITLE = 'How Charts Are Made | Birth Chart Library'
const DESCRIPTION = 'Where Birth Chart Library gets its birth data, how many charts have a rated birth time, how charts are calculated, how bios are written, and what has been corrected.'

export const getStaticProps: GetStaticProps<{ coverage: ChartCoverage; library: { AA: number; A: number; B: number } }> = async () => ({
  props: { coverage: await getChartCoverage(), library: await openLibraryRatings() },
  revalidate: 3600, // the count of open library charts changes with one setting
})

export default function MethodPage({ coverage, library }: { coverage: ChartCoverage; library: { AA: number; A: number; B: number } }) {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/method" />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content="https://birthchartlibrary.com/method" />
        <meta property="og:type" content="article" />
      </Head>
      <MethodContent coverage={coverage} library={library} />
    </>
  )
}
