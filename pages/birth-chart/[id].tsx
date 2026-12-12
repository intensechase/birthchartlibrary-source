import { ogChart } from '@/lib/share/og-url'
import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { useEffect } from 'react'
import { track } from '@/lib/track'
import { getUser } from '@/lib/auth'
import { queryOne, parseJsonb } from '@/lib/db'
import { decryptBirthFields } from '@/lib/crypto'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import type { CelebView } from '@/lib/redesign/celeb-view'
import { TextPage } from '@/components/redesign/Learn'
import MinePage, { OwnerLine, OwnerFoot, SharedBar, titleOf } from '@/components/redesign/MinePage'

interface Props {
  notFound?: boolean
  noData?: boolean
  chartData?: BirthChartData
  label?: string
  birthDate?: string
  birthTime?: string | null
  birthCity?: string
  isOwner?: boolean
  own?: boolean // the reader's own chart (lights My chart in the header)
  isPublic?: boolean
  chartId?: string
  sunSign?: string | null
  moonSign?: string | null
  risingSign?: string | null
  mercurySign?: string | null
  venusSign?: string | null
  marsSign?: string | null
  metaTitle?: string
  metaDescription?: string
  // stage 'mine'
  view?: CelebView | null
  subjectName?: string | null
}

export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const id = context.params?.id as string
  // Chart ids are UUIDs; anything else is simply not found (it used to reach the DB and 500).
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id ?? '')) return { notFound: true }

  const [user, chartRow] = await Promise.all([
    getUser(context),
    queryOne<{ id: string; user_id: string; label: string; birth_date: string; birth_time: string | null; birth_city: string; birth_lat: number; birth_lng: number; timezone: string; chart_data: unknown; is_public: boolean; is_primary: boolean; subject_name: string | null; birth_time_enc: string | null; birth_city_enc: string | null; birth_lat_enc: string | null; birth_lng_enc: string | null }>(
      'SELECT id, user_id, label, birth_date, birth_time, birth_city, birth_lat, birth_lng, timezone, chart_data, is_public, is_primary, subject_name, birth_time_enc, birth_city_enc, birth_lat_enc, birth_lng_enc FROM birth_charts WHERE id = $1',
      [id]
    ),
  ])

  if (!chartRow) return { notFound: true }

  // Verify access: owner or public
  if (!chartRow.is_public && (!user || user.id !== chartRow.user_id)) {
    return { notFound: true }
  }

  // Prefer encrypted columns; fall back to plaintext during the dual-write
  // window (migration 0013). After the backfill + drop, only _enc remains.
  const decrypted = decryptBirthFields(chartRow)
  const chart = { ...chartRow, ...decrypted }

  const chartData = parseJsonb<BirthChartData | null>(chart.chart_data)
  if (!chartData) {
    return {
      props: {
        noData: true,
        metaTitle: `${chart.label || 'Chart'}: Birth Chart`,
        metaDescription: 'Chart data is not available.',
      },
    }
  }

  const isOwner = !!user && user.id === chart.user_id

  const sunSign     = chartData.planets.find(p => p.planet === 'SUN')?.sign     ?? null
  const moonSign    = chartData.planets.find(p => p.planet === 'MOON')?.sign    ?? null
  const risingSign  = chartData.ascendantSign ?? null
  const mercurySign = chartData.planets.find(p => p.planet === 'MERCURY')?.sign ?? null
  const venusSign   = chartData.planets.find(p => p.planet === 'VENUS')?.sign   ?? null
  const marsSign    = chartData.planets.find(p => p.planet === 'MARS')?.sign    ?? null

  // Stage 'mine': read like a celebrity chart. "Your" only for the owner's own
  // chart; anyone else opening a shared link reads it in the third person.
  let view: CelebView
  const subjectName = chart.subject_name || (isOwner ? null : 'this person')
  const { buildMineView } = await import('@/lib/redesign/mine-view')
  view = await buildMineView({ chart: chartData, birthDate: chart.birth_date, birthTime: chart.birth_time ?? null, birthCity: chart.birth_city ?? '', subjectName, lat: chart.birth_lat, lng: chart.birth_lng })

  return {
    props: {
      chartData,
      label: chart.label || 'My Chart',
      birthDate: chart.birth_date,
      birthTime: chart.birth_time ?? null,
      birthCity: chart.birth_city ?? '',
      isOwner,
      own: isOwner && !chart.subject_name,
      isPublic: chart.is_public,
      chartId: chart.id,
      sunSign,
      moonSign,
      risingSign,
      mercurySign,
      venusSign,
      marsSign,
      view: view ? JSON.parse(JSON.stringify(view)) : null,
      subjectName: chart.subject_name || null,
      metaTitle: `${chart.label || 'My Chart'}: Birth Chart`,
      // No birth date, time or place in the page's own description either (owner 12/10, guide 9 words rule):
      // it is what link previews show. Signs only; rising only with a birth time.
      metaDescription: `${chart.label ? `Birth chart for ${chart.label}` : 'A birth chart'}: ${[sunSign && `${sunSign} Sun`, moonSign && `${moonSign} Moon`, chart.birth_time && risingSign && `${risingSign} Rising`].filter(Boolean).join(', ')}. Planets, houses and aspects, read plainly.`,
    },
  }
}

export default function ChartDetailPage({ noData, chartData, label, birthDate, birthTime, birthCity, isOwner, isPublic: initialIsPublic, chartId, sunSign, moonSign, risingSign, mercurySign, venusSign, marsSign, metaTitle, metaDescription, view, subjectName, own }: Props) {
  useEffect(() => { if (own) track('my_chart_opened') }, [own, chartId])

  const shareUrl = `https://birthchartlibrary.com/birth-chart/${chartId}`

  // Names the chart, never its details: the route draws it only while the chart is public, with no
  // birth date, time or place (guide 9).
  function buildOgUrl(sq = false) {
    return ogChart(chartId ?? '', sq)
  }

  const ogImageUrl = chartId ? buildOgUrl() : null
  // Whether search engines and share cards see this chart: as saved when the page loaded.
  const isPublic = initialIsPublic ?? false

  const head = (
    <Head>
      {/* Plain on purpose: Analytics records page titles, and chart names are private. */}
      <title>Birth chart | Birth Chart Library</title>
      {isPublic && metaDescription && <meta name="description" content={metaDescription} />}
      {/* Decision 19: personal charts are never listed by search engines, public or not. Public = link only. */}
      <meta name="robots" content="noindex" />
      {isPublic && ogImageUrl && (
        <>
          <meta property="og:title" content={metaTitle || 'Birth Chart'} />
          <meta property="og:description" content={metaDescription || ''} />
          <meta property="og:image" content={ogImageUrl} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:url" content={shareUrl} />
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={metaTitle || 'Birth Chart'} />
          <meta name="twitter:description" content={metaDescription || ''} />
          <meta name="twitter:image" content={ogImageUrl} />
        </>
      )}
    </Head>
  )

  // A saved chart whose data could not be read (getServerSideProps sends noData).
  if (noData || !view || !chartId) {
    return (
      <>
        {head}
        <TextPage title="This chart is not available" art={false}>
          <p>The data for this chart could not be read. Please <Link href="/birth-chart?new=1">make the chart again</Link>.</p>
        </TextPage>
      </>
    )
  }

  const shareText = [sunSign && `${sunSign} Sun`, moonSign && `${moonSign} Moon`, risingSign && `${risingSign} Rising`].filter(Boolean).join(', ')
  const privacy = { isPublic, timed: !!birthTime, shareText, ogUrl: buildOgUrl, fileBase: (label || 'birth-chart').toLowerCase().replace(/\s+/g, '-') }
  const line = isOwner ? <OwnerLine chartId={chartId} own={!subjectName} subject={subjectName} privacy={privacy} /> : undefined
  const foot = isOwner ? <OwnerFoot chartId={chartId} own={!subjectName} /> : <SharedBar />
  const heading = isOwner ? undefined : subjectName ? titleOf(subjectName) : { title: 'A shared birth chart', whose: 'this person’s' }
  return (
    <>
      {head}
      <MinePage chart={{ view, birthDate: birthDate!, birthTime: birthTime ?? null, birthCity: birthCity ?? '', subjectName: isOwner ? subjectName ?? null : subjectName ?? 'this person' }} line={line} foot={foot} heading={heading} />
    </>
  )
}
