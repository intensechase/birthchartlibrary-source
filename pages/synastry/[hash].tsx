import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { queryOne, query } from '@/lib/db'
import { getUser } from '@/lib/auth'
import type { RelationshipType } from '@/lib/swisseph/synastry'
import { comparePair, dayOf, type ShownSigns, type Side } from '@/lib/swisseph/compare'
import { dayCharts } from '@/lib/swisseph/synastry-score'
import type { Span } from '@/lib/day-span'
import { ADB_URL_SQL } from '@/lib/celebrities'
import { getLibraryPerson } from '@/lib/library-charts'
import { tierText, type SynastryScore } from '@/lib/swisseph/synastry-score'
import type { SynastryAspect } from '@/lib/swisseph/synastry'
import type { HouseOverlay } from '@/lib/swisseph/overlays'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import SynastryView, { YOU, type SynSide } from '@/components/redesign/SynastryView'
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
  overlays: HouseOverlay[]
  score: SynastryScore
  relationshipType: string
  createdAt: string
}

// mine: the signed-in reader saved this comparison; their own chart's side then reads "You".
export default function SynastryReadingPage({ reading, mine = false }: { reading: Reading; mine?: boolean }) {
  const easy = reading.aspects.filter(a => a.isHarmonic)
  const hard = reading.aspects.filter(a => !a.isHarmonic)
  const nameA = reading.personA.name || 'Person A'
  const nameB = reading.personB.name || 'Person B'

  const title = `${nameA} & ${nameB} Synastry Reading`
  // Saved before 12/13 the label was "B tier"; say it in words from the stored tier when there is one.
  const matchLabel = reading.score.tier ? `${tierText(reading.score)} match` : reading.score.label

  const head = (
    <Head>
      {/* Plain on purpose: Analytics records page titles, and names are private. */}
      <title>Saved comparison | Birth Chart Library</title>
      <meta name="description" content={`Synastry compatibility reading between ${nameA} and ${nameB}. ${matchLabel}, easy aspects: ${easy.length}, hard aspects: ${hard.length}.`} />
      <meta name="robots" content="noindex" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={`${matchLabel} · ${easy.length} easy · ${hard.length} hard · ${reading.relationshipType}`} />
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
          score={reading.score} aspects={reading.aspects} overlays={reading.overlays}
          crumbs={[{ label: 'Calculators', href: '/calculators' }, { label: 'Compare two charts', href: '/calculators/synastry' }]}
          kicker={`${rel} comparison`}
        >
          <div className="mbar">
            {mine
              ? <div><b>Your saved comparison.</b><span>Only people you send this link to can open it.</span></div>
              : <div><b>A comparison someone shared with you.</b><span>Compare your own two charts, free, no account needed.</span></div>}
            <Link className="btn" href={mine ? '/account#comparisons' : '/calculators/synastry'}>{mine ? 'All your comparisons' : 'Compare two charts'}</Link>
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

export const getServerSideProps: GetServerSideProps = async ({ params, req, res }) => {
  const hash = params?.hash as string
  if (!hash || !/^[a-f0-9]{12}$/.test(hash)) return { notFound: true }

  const row = await queryOne<{
    hash: string
    user_id: string | null
    person_a: Person
    person_b: Person
    chart_a: BirthChartData
    chart_b: BirthChartData
    aspects: SynastryAspect[]
    score: { label: string; score: number }
    relationship_type: string
    created_at: string
  }>(
    `SELECT hash, user_id, person_a, person_b, chart_a, chart_b, aspects, score, relationship_type, created_at
     FROM synastry_readings WHERE hash = $1`,
    [hash]
  )

  if (!row) return { notFound: true }

  // The reader who saved it sees their own chart's side as "You" (the compare page does the same, 12/13): a side
  // whose name and birth date match one of their own charts (not one made for someone else). Names only change on
  // screen; the saved row keeps what it was saved with.
  const user = await getUser({ req: req as never, res: res as never })
  const mine = !!user && row.user_id === user.id
  if (mine) {
    const own = await query<{ label: string | null; d: string }>(
      `SELECT label, to_char(birth_date, 'YYYY-MM-DD') d FROM birth_charts WHERE user_id = $1 AND subject_name IS NULL`, [user!.id])
    const isMe = (p: Person) => !p.slug && own.some(c => c.d === String(p.birthDate).slice(0, 10) && (p.name === c.label || /^my chart$/i.test(p.name)))
    if (isMe(row.person_a)) row.person_a = { ...row.person_a, name: YOU }
    else if (isMe(row.person_b)) row.person_b = { ...row.person_b, name: YOU }
  }
  // Anyone else gets a neutral name in place of a stock chart label ("My Chart's Venus" reads oddly to a friend;
  // one word, because contact lines use the first word of each name).
  const stock = /^(my chart|another chart for me|you)$/i
  if (!mine) {
    const hidden = (['person_a', 'person_b'] as const).filter(k => stock.test(row[k].name?.trim() ?? ''))
    // Both hidden: "the other person" twice would not say who is who.
    for (const k of hidden) row[k] = { ...row[k], name: hidden.length === 1 ? 'Someone' : k === 'person_a' ? 'First person' : 'Second person' }
  }

  // Readings saved before 2026-11-24 did not say whether the time was known; those
  // rows were filled in by hand, so a missing mark means not known.
  const side = async (chart: BirthChartData, p: Person): Promise<Side> =>
    ({ chart, timed: p.timeKnown === true, day: p.timeKnown === true ? undefined : p.day ? dayCharts(chart, p.day) : await dayOf(chart) })
  const [a, b] = await Promise.all([side(row.chart_a, row.person_a), side(row.chart_b, row.person_b)])
  const { aspects, overlays, score, signsA, signsB } = comparePair(await compareTexts(), a, b, row.relationship_type as RelationshipType)
  // A celebrity's birth data needs its link back to Astro-Databank.
  const adbOf = async (p: Person) => (p.slug && p.timeKnown
    ? (await queryOne<{ adb: string | null }>(`SELECT ${ADB_URL_SQL} FROM celebrities WHERE slug = $1`, [p.slug]))?.adb ?? (await getLibraryPerson(p.slug))?.link ?? null : null)
  const shown = ({ name, birthDate, birthCity, slug }: Person) => ({ name, birthDate, birthCity, ...(slug ? { slug } : {}) })
  const [adbA, adbB] = await Promise.all([adbOf(row.person_a), adbOf(row.person_b)])

  return {
    props: {
      mine,
      reading: {
        hash: row.hash,
        personA: shown(row.person_a),
        personB: shown(row.person_b),
        chartA: row.chart_a,
        chartB: row.chart_b,
        aspects, overlays, score, signsA, signsB, adbA, adbB,
        relationshipType: row.relationship_type,
        createdAt: row.created_at,
      },
    },
  }
}
