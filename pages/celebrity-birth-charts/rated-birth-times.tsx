import Head from 'next/head'
import type { GetStaticProps } from 'next'
import { getRatedCelebrities, type RatedCeleb } from '@/lib/celebrities'
import { breadcrumbSchema, itemListSchema, jsonLd } from '@/lib/schema'
import Link from 'next/link'
import { RATING_MEANINGS, VERIFIED_RATINGS } from '@/lib/birth-time-source'
import ListPage from '@/components/redesign/ListPage'

const HEADINGS: Record<string, string> = {
  AA: 'AA: from a birth record',
  A: 'A: quoted from memory',
  B: 'B: from a biography',
}

// Stage 'library': the same list and words as list cards, grouped by rating.
function RdRated({ celebs }: { celebs: RatedCeleb[] }) {
  return (
    <ListPage
      crumbs={[{ label: 'Celebrity charts', href: '/celebrity-birth-charts' }, { label: 'Rated birth times' }]}
      title="Celebrity charts with a rated birth time"
      sub={`A Rising sign and house placements are only as good as the birth time behind them. Four minutes can change a degree on the Ascendant, and many published times are rounded, remembered or simply repeated. These ${celebs.length} featured charts use a time that Astro-Databank has sourced and rated, and each page links to its entry there.`}
      extra={<p className="sub">The rating says where the time came from. It doesn’t say anything about what the chart means. <Link href="/method">See how we check our charts</Link>.</p>}
      filterLabel="Filter by rating"
      filters={VERIFIED_RATINGS.map(r => ({ key: r, label: r }))}
      groups={VERIFIED_RATINGS.map(r => {
        const group = celebs.filter(c => c.rating === r)
        return {
          id: `rating-${r.toLowerCase()}`,
          title: HEADINGS[r],
          lede: `${group.length} charts. Astro-Databank’s meaning: ${RATING_MEANINGS[r]}.`,
          people: group.map(c => ({ name: c.name, slug: c.slug, sun: c.sun_sign, small: c.sun_sign ? `${c.sun_sign} Sun` : null, tags: [r], adb: c.adb })),
        }
      }).filter(g => g.people.length)}
    />
  )
}

const URL = 'https://birthchartlibrary.com/celebrity-birth-charts/rated-birth-times'
const TITLE = 'Celebrity Birth Charts With Rated Birth Times'
const DESCRIPTION = 'Featured celebrity birth charts whose birth time has a Rodden rating from Astro-Databank: birth records, quotes from memory and biographies, with a link to each source.'

export const getStaticProps: GetStaticProps<{ celebs: RatedCeleb[] }> = async () => ({
  props: { celebs: await getRatedCelebrities() },
  revalidate: 86400,
})

export default function RatedBirthTimesPage({ celebs }: { celebs: RatedCeleb[] }) {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" key="canonical" href={URL} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={URL} />
        <meta property="og:type" content="website" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemListSchema(celebs.map(c => ({ name: c.name, url: `https://birthchartlibrary.com/celebrity-birth-charts/${c.slug}` })))) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Celebrity Birth Charts', url: 'https://birthchartlibrary.com/celebrity-birth-charts' },
        { name: 'Rated Birth Times', url: URL },
      ])) }} />
      <main className="rdp"><RdRated celebs={celebs} /></main>
    </>
  )
}
