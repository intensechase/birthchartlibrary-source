import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { queryOne } from '@/lib/db'
import type { RelationshipType } from '@/lib/swisseph/synastry'
import { comparePair, dayOf, type ShownSigns, type Side } from '@/lib/swisseph/compare'
import { dayCharts } from '@/lib/swisseph/synastry-score'
import type { Span } from '@/lib/day-span'
import { ADB_URL_SQL } from '@/lib/celebrities'
import { type SynastryScore } from '@/lib/swisseph/synastry-score'
import type { SynastryAspect } from '@/lib/swisseph/synastry'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import SynastryView, { type SynSide } from '@/components/redesign/SynastryView'
import { NextLinks } from '@/components/redesign/Learn'
import { compareTexts } from '@/lib/content/compare-texts'

interface Person {
  name: string
  birthDate: string
  birthCity: string
  timeKnown?: boolean
  slug?: string   // a celebrity
  day?: Record<string, Span>   // no birth time: both midnights of the day
}

interface Reading {
  signsA: ShownSigns
  signsB: ShownSigns
  adbA: string | null
  adbB: string | null
  hash: string
  personA: Person
  personB: Person
  chartA: BirthChartData
  chartB: BirthChartData
  aspects: SynastryAspect[]
  score: SynastryScore
  relationshipType: string
  createdAt: string
}

export default function SynastryReadingPage({ reading }: { reading: Reading }) {
  const harmonious = reading.aspects.filter(a => a.isHarmonic)
  const tense = reading.aspects.filter(a => !a.isHarmonic)
  const nameA = reading.personA.name || 'Person A'
  const nameB = reading.personB.name || 'Person B'

  const title = `${nameA} & ${nameB} Synastry Reading`

  const head = (
    <Head>
      {/* Plain on purpose: Analytics records page titles, and names are private. */}
      <title>Saved comparison | Birth Chart Library</title>
      <meta name="description" content={`Synastry compatibility reading between ${nameA} and ${nameB}. ${reading.score.label}, ${harmonious.length} harmonious aspects, ${tense.length} growth edges.`} />
      <meta name="robots" content="noindex" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={`${reading.score.label} · ${harmonious.length} harmonious · ${tense.length} tense · ${reading.relationshipType}`} />
    </Head>
  )

  // Stage 'finish': the same layout as the calculator result (SynastryView).
  const side = (signs: ShownSigns, p: Person, name: string, adb: string | null): SynSide => ({ name, ...signs, slug: p.slug, adb })
  const s1 = reading.chartA.planets.find(p => p.planet === 'SUN')?.sign
  const s2 = reading.chartB.planets.find(p => p.planet === 'SUN')?.sign
  const pair = s1 && s2 ? [s1, s2].map(x => x.toLowerCase()).sort().join('-and-') : null
  const rel = reading.relationshipType.charAt(0).toUpperCase() + reading.relationshipType.slice(1)
  return (
    <>
      {head}
      <main className="rdp"><div className="lrn">
        <SynastryView
          a={side(reading.signsA, reading.personA, nameA, reading.adbA)} b={side(reading.signsB, reading.personB, nameB, reading.adbB)}
          score={reading.score} aspects={reading.aspects}
          crumbs={[{ label: 'Calculators', href: '/calculators' }, { label: 'Compare two charts', href: '/calculators/synastry' }]}
          kicker={`${rel} comparison`}
        >
          <div className="mbar">
            <div><b>A comparison someone shared with you.</b><span>Compare your own two charts, free, no account needed.</span></div>
            <Link className="btn" href="/calculators/synastry">Compare two charts</Link>
          </div>
        </SynastryView>
        <NextLinks id="next" links={[
          ...(pair && s1 && s2 ? [{ href: `/compatibility/${pair}`, title: `${s1} and ${s2} compatibility`, sub: 'The two Sun signs together' }] : []),
          { href: '/love/celebrity-couples', title: 'Famous couples', sub: 'Real couples, scored the same way' },
        ]} />
      </div></main>
    </>
  )
}

export const getServerSideProps: GetServerSideProps = async ({ params }) => {
  const hash = params?.hash as string
  if (!hash || !/^[a-f0-9]{12}$/.test(hash)) return { notFound: true }

  const row = await queryOne<{
    hash: string
    person_a: Person
    person_b: Person
    chart_a: BirthChartData
    chart_b: BirthChartData
    aspects: SynastryAspect[]
    score: { label: string; score: number }
    relationship_type: string
    created_at: string
  }>(
    `SELECT hash, person_a, person_b, chart_a, chart_b, aspects, score, relationship_type, created_at
     FROM synastry_readings WHERE hash = $1`,
    [hash]
  )

  if (!row) return { notFound: true }

  // Readings saved before 2026-11-24 did not say whether the time was known; those
  // rows were filled in by hand, so a missing mark means not known.
  const side = async (chart: BirthChartData, p: Person): Promise<Side> =>
    ({ chart, timed: p.timeKnown === true, day: p.timeKnown === true ? undefined : p.day ? dayCharts(chart, p.day) : await dayOf(chart) })
  const [a, b] = await Promise.all([side(row.chart_a, row.person_a), side(row.chart_b, row.person_b)])
  const { aspects, score, signsA, signsB } = comparePair(await compareTexts(), a, b, row.relationship_type as RelationshipType)
  // A celebrity's birth data needs its link back to Astro-Databank.
  const adbOf = async (p: Person) => (p.slug && p.timeKnown
    ? (await queryOne<{ adb: string | null }>(`SELECT ${ADB_URL_SQL} FROM celebrities WHERE slug = $1`, [p.slug]))?.adb ?? null : null)
  const shown = ({ name, birthDate, birthCity, slug }: Person) => ({ name, birthDate, birthCity, ...(slug ? { slug } : {}) })
  const [adbA, adbB] = await Promise.all([adbOf(row.person_a), adbOf(row.person_b)])

  return {
    props: {
      reading: {
        hash: row.hash,
        personA: shown(row.person_a),
        personB: shown(row.person_b),
        chartA: row.chart_a,
        chartB: row.chart_b,
        aspects, score, signsA, signsB, adbA, adbB,
        relationshipType: row.relationship_type,
        createdAt: row.created_at,
      },
    },
  }
}
