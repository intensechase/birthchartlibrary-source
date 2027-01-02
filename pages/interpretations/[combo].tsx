import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import { PLANETS, SIGNS } from '@/lib/interpretations'
import { readings } from '@/lib/content/read'
import { dbGetPlanetInSign, dbGetPlanetInHouse, dbGetCombinedInterpretation } from '@/lib/interpretations/db'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { PLANET_SLUG_LIST, SLUG_TO_PLANET_KEY, SIGN_LIST_LOWER } from '@/lib/constants'
import { placementWhere } from '@/lib/celebrities'
import { BODY_ICON, DISC, GROUP_COLOR, HOUSE_KEYS, houseDisc, signIcon } from '@/lib/redesign/astro'
import type { HomePerson } from '@/lib/redesign/home-view'
import { Facts, Fold, LearnHero, NextLinks, People, PrevNext, Prose, TileGrid } from '@/components/redesign/Learn'
import PlanetBirthday, { AskNext } from '@/components/redesign/PlanetBirthday'
import { ogTopic } from '@/lib/share/og-url'

const ordinalOf = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`)

const PLANET_ORDER = PLANET_SLUG_LIST
const PLANET_KEYS = SLUG_TO_PLANET_KEY
const SIGN_NAMES = SIGN_LIST_LOWER

function capitalize(s: string) { return s.charAt(0).toUpperCase() + s.slice(1) }
function planetLabel(key: string) { return PLANETS[key]?.name || key }

interface Props {
  type: 'sign' | 'house'
  planetSlug: string
  planetKey: string
  planetName: string
  signOrHouse: string
  title: string
  metaDescription: string
  interpretation: string
  combinedInterpretations: { house: number; text: string }[] | null
  /** House pages: the same sign-by-house texts, grouped by sign (owner 12/13: answers "what about my sign?"). */
  bySign?: { sign: string; text: string }[]
  relatedLinks: { href: string; label: string }[]
  people?: HomePerson[]
  facts: { label: string; value: string; href?: string }[]
}

// The at-a-glance tiles (12/8), worked out at build time so the lookups stay out of the browser bundle.
// Sign pages: dignity, element and mode, the sign's ruler. House pages: what it covers, its kind, its
// natural sign, and the planet's joy where it has one (Lilly, Christian Astrology I ch 7).
const SUN_HOUR: Record<number, string> = {
  1: 'The last hours before sunrise', 2: 'The small hours before dawn', 3: 'Just after midnight',
  4: 'Late evening, before midnight', 5: 'The evening', 6: 'Early evening, just after sunset',
  7: 'Late afternoon, before sunset', 8: 'Mid-afternoon', 9: 'Early afternoon',
  10: 'Late morning, toward noon', 11: 'Mid-morning', 12: 'Just after sunrise',
}

async function glanceFacts(planetKey: string, at: { sign: string } | { house: number }): Promise<Props['facts']> {
  const { BODY_NAME, MODE_OF, ELEMENT_OF, HOUSE_KEYS: KEYS } = await import('@/lib/redesign/astro')
  const { RULER, modernRuler, DIGNITY_LABEL } = await import('@/lib/redesign/texts')
  const { dignityOf, secondDignityOf, dignityTag } = await import('@/lib/redesign/celeb-view')
  if ('sign' in at) {
    const s = at.sign, d = dignityOf(planetKey, s), mr = modernRuler(s)
    return [
      { label: 'Dignity', value: d ? dignityTag({ dignity: d, dignity2: secondDignityOf(planetKey, s) }, DIGNITY_LABEL) : 'Outside the old scheme', href: '/blog/planetary-dignity-rulership-exaltation' },
      { label: 'Element and mode', value: `${ELEMENT_OF[s]}, ${MODE_OF[s].toLowerCase()}`, href: `/zodiac-signs/${s.toLowerCase()}` },
      { label: `${s} is ruled by`, value: BODY_NAME[RULER[s]] + (mr ? ` (modern: ${BODY_NAME[mr]})` : ''), href: `/astrology-planets/${RULER[s].toLowerCase()}` },
    ]
  }
  const h = at.house, JOY: Record<string, number> = { MERCURY: 1, MOON: 3, VENUS: 5, MARS: 6, SUN: 9, JUPITER: 11, SATURN: 12 }
  const natural = SIGN_LIST_LOWER[h - 1]
  return [
    { label: 'The house covers', value: KEYS[h], href: `/astrology-houses/${h}` },
    { label: 'Kind', value: h % 3 === 1 ? 'Angular' : h % 3 === 2 ? 'Succedent' : 'Cadent', href: '/astrology-houses' },
    { label: 'Natural sign', value: natural.charAt(0).toUpperCase() + natural.slice(1), href: `/zodiac-signs/${natural}` },
    ...(JOY[planetKey] === h ? [{ label: 'Joy', value: `${BODY_NAME[planetKey]} has its joy here`, href: `/astrology-houses/${h}` }] : []),
    // The Sun's house gives the time of day (sun time), but only in houses built on the daily turn (Placidus):
    // the fact lives here and in the chart card's code line, never in the house text (owner 12/15).
    ...(planetKey === 'SUN' ? [{ label: 'Born around', value: `${SUN_HOUR[h]}, by sun time (Placidus houses)` }] : []),
  ]
}

// Ranked people for the redesign (same match as getCelebritiesWithPlacement).
async function rankedPeople(planetKey: string, placement: { sign: string } | { house: number }): Promise<HomePerson[] | undefined> {
  const { peopleWhere } = await import('@/lib/redesign/people')
  const { where, params } = placementWhere(planetKey, placement)
  try { return await peopleWhere(where, params) } catch { return [] }
}

export const getStaticPaths: GetStaticPaths = async () => {
  const paths: { params: { combo: string } }[] = []

  // Planet-in-sign: sun-in-aries, moon-in-taurus, etc.
  for (const planet of PLANET_ORDER) {
    for (const sign of SIGN_NAMES) {
      paths.push({ params: { combo: `${planet}-in-${sign}` } })
    }
  }

  // Planet-in-house: sun-in-house-1, moon-in-house-2, etc.
  for (const planet of PLANET_ORDER) {
    for (let h = 1; h <= 12; h++) {
      paths.push({ params: { combo: `${planet}-in-house-${h}` } })
    }
  }

  return { paths: [], fallback: 'blocking' }
}

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const combo = params?.combo as string

  // Parse: "sun-in-aries" or "sun-in-house-3"
  const houseMatch = combo.match(/^(.+?)-in-house-(\d+)$/)
  const signMatch = combo.match(/^(.+?)-in-(.+)$/)

  if (houseMatch) {
    // Planet in house
    const planetSlug = houseMatch[1]
    const house = parseInt(houseMatch[2])
    const planetKey = PLANET_KEYS[planetSlug]
    if (!planetKey || house < 1 || house > 12) return { notFound: true }

    const pName = planetLabel(planetKey)
    const houseKw = (await (await import('@/lib/content/hubs')).hubTexts()).house(house)?.keywords ?? []
    const interpretation = await dbGetPlanetInHouse(planetKey, house)
    const ordinal = house === 1 ? '1st' : house === 2 ? '2nd' : house === 3 ? '3rd' : `${house}th`

    const people = await rankedPeople(planetKey, { house })

    const relatedLinks: { href: string; label: string }[] = []
    // Other planets in this house
    for (const p of PLANET_ORDER) {
      if (p === planetSlug) continue
      const pk = PLANET_KEYS[p]
      if ((await readings('planet_house')).text({ planet: pk, house })) {
        relatedLinks.push({ href: `/interpretations/${p}-in-house-${house}`, label: `${planetLabel(pk)} in the ${ordinal} House` })
      }
    }
    // This planet in other houses
    for (let h = 1; h <= 12; h++) {
      if (h === house) continue
      const o = h === 1 ? '1st' : h === 2 ? '2nd' : h === 3 ? '3rd' : `${h}th`
      relatedLinks.push({ href: `/interpretations/${planetSlug}-in-house-${h}`, label: `${pName} in the ${o} House` })
    }

    return {
      props: {
        type: 'house',
        planetSlug,
        planetKey,
        planetName: pName,
        signOrHouse: `${ordinal} House`,
        title: `${pName} in the ${ordinal} House: Birth Chart Interpretation`,
        metaDescription: `What does ${pName} in the ${ordinal} house mean? Themes: ${houseKw.slice(0, 3).join(', ')}. Read this placement in a natal chart, sign by sign.`,
        interpretation,
        combinedInterpretations: null,
        bySign: (await Promise.all(SIGN_NAMES.map(async s => ({ sign: capitalize(s), text: await dbGetCombinedInterpretation(planetKey, capitalize(s), house) })))).filter(x => x.text),
        relatedLinks: relatedLinks.slice(0, 12),
        ...(people ? { people } : {}),
        facts: await glanceFacts(planetKey, { house }),
      },
    }
  }

  if (signMatch && !houseMatch) {
    // Planet in sign
    const planetSlug = signMatch[1]
    const signSlug = signMatch[2]
    const planetKey = PLANET_KEYS[planetSlug]
    const signName = capitalize(signSlug)
    if (!planetKey || !SIGN_NAMES.includes(signSlug)) return { notFound: true }

    const pName = planetLabel(planetKey)
    const interpretation = await dbGetPlanetInSign(planetKey, signName)

    // Combined interpretations (planet in sign through each house)
    const combinedResults = await Promise.all(
      Array.from({ length: 12 }, (_, i) => dbGetCombinedInterpretation(planetKey, signName, i + 1))
    )
    const combinedInterpretations = combinedResults
      .map((text, i) => ({ house: i + 1, text }))
      .filter(c => c.text)

    // People whose own chart has this placement (read from chart_data).
    const people = await rankedPeople(planetKey, { sign: signName })

    const relatedLinks: { href: string; label: string }[] = []
    // Other planets in this sign
    for (const p of PLANET_ORDER) {
      if (p === planetSlug) continue
      const pk = PLANET_KEYS[p]
      if ((await readings('planet_sign')).text({ planet: pk, sign: signName })) {
        relatedLinks.push({ href: `/interpretations/${p}-in-${signSlug}`, label: `${planetLabel(pk)} in ${signName}` })
      }
    }
    // This planet in other signs
    for (const s of SIGN_NAMES) {
      if (s === signSlug) continue
      relatedLinks.push({ href: `/interpretations/${planetSlug}-in-${s}`, label: `${pName} in ${capitalize(s)}` })
    }

    return {
      props: JSON.parse(JSON.stringify({
        type: 'sign',
        planetSlug,
        planetKey,
        planetName: pName,
        signOrHouse: signName,
        title: `${pName} in ${signName}: Birth Chart Interpretation`,
        metaDescription: `What does ${pName} in ${signName} mean in your birth chart? Explore this placement's traits, strengths, challenges, and how it plays out in each house.`,
        interpretation,
        combinedInterpretations,
        relatedLinks: relatedLinks.slice(0, 12),
        ...(people ? { people } : {}),
        facts: await glanceFacts(planetKey, { sign: signName }),
      })),
      revalidate: 604800,
    }
  }

  return { notFound: true }
}

export default function InterpretationPage({ type, planetSlug, planetKey, planetName, signOrHouse, title, metaDescription, interpretation, combinedInterpretations, bySign, relatedLinks, people, facts }: Props) {
  const isSign = type === 'sign'
  const canonicalPath = `/interpretations/${planetSlug}-in-${isSign ? signOrHouse.toLowerCase() : `house-${signOrHouse.split(' ')[0].replace(/[a-z]/g, '')}`}`

  const paragraphs = interpretation
    ? interpretation.replace(/\r\n/g, '\n').split('\n\n').filter(p => p.trim())
    : []
  const faqItems: { question: string; answer: string }[] = []
  if (paragraphs.length > 0) {
    faqItems.push({
      question: isSign
        ? `What does ${planetName} in ${signOrHouse} mean in astrology?`
        : `What does ${planetName} in the ${signOrHouse} mean in a birth chart?`,
      answer: paragraphs[0].trim().slice(0, 450),
    })
  }
  if (paragraphs.length > 1) {
    faqItems.push({
      question: isSign
        ? `How does ${planetName} in ${signOrHouse} affect personality?`
        : `How does ${planetName} in the ${signOrHouse} influence someone's life?`,
      answer: paragraphs[1].trim().slice(0, 450),
    })
  }

  return (
    <>
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="description" content={metaDescription} />
        {/* Share image (design review #22, 12/10). */}
        <meta property="og:title" content={title} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" key="og:image" content={ogTopic(`interp${canonicalPath.slice('/interpretations'.length)}`)} />
        <link rel="canonical" key="canonical" href={`https://birthchartlibrary.com${canonicalPath}`} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Interpretations', url: 'https://birthchartlibrary.com/astrology-interpretations' },
        { name: title, url: `https://birthchartlibrary.com${canonicalPath}` },
      ])) }} />
      {faqItems.length >= 2 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqItems)) }} />
      )}

      {(() => {
        const houseNum = isSign ? 0 : parseInt(signOrHouse, 10)
        const ord = isSign ? '' : ordinalOf(houseNum)
        const where = isSign ? signOrHouse : `the ${ord} house`
        const the = ['SUN', 'MOON', 'NORTH_NODE'].includes(planetKey) ? `the ${planetName}` : planetName
        const pDisc = { color: DISC[planetKey] ?? DISC.RISING, icon: BODY_ICON[planetKey] }
        const el = isSign ? SIGNS[signOrHouse]?.element ?? 'Fire' : ''
        const signSlug = signOrHouse.toLowerCase()
        const planetTiles = PLANET_ORDER.filter(p => p !== planetSlug).map(p => {
          const k = PLANET_KEYS[p]
          return { href: isSign ? `/interpretations/${p}-in-${signSlug}` : `/interpretations/${p}-in-house-${houseNum}`, label: planetLabel(k), dot: DISC[k] ?? DISC.RISING, sub: isSign ? signOrHouse : `${ord} house` }
        })
        const placeTiles = isSign
          ? SIGN_NAMES.filter(s => s !== signSlug).map(s => ({ href: `/interpretations/${planetSlug}-in-${s}`, label: capitalize(s), sub: SIGNS[capitalize(s)]?.element, dot: GROUP_COLOR[SIGNS[capitalize(s)]?.element ?? 'Fire'] }))
          : Array.from({ length: 12 }, (_, i) => i + 1).filter(h => h !== houseNum).map(h => ({ href: `/interpretations/${planetSlug}-in-house-${h}`, label: `${ordinalOf(h)} house`, sub: HOUSE_KEYS[h].split(', ')[0] }))
        // Previous / Next (design review #21): the same planet, one sign or house over, wrapping
        // like the sign and house pages do (Pisces -> Aries, 12th -> 1st).
        const step = (d: number) => {
          if (isSign) {
            const s = SIGN_NAMES[(SIGN_NAMES.indexOf(signSlug) + d + 12) % 12]
            return { href: `/interpretations/${planetSlug}-in-${s}`, label: `${planetName} in ${capitalize(s)}` }
          }
          const h = ((houseNum - 1 + d + 12) % 12) + 1
          return { href: `/interpretations/${planetSlug}-in-house-${h}`, label: `${planetName} in the ${ordinalOf(h)} house` }
        }
        return (
          <main className="rdp"><div className="lrn">
            <LearnHero
              crumbs={[{ label: 'Interpretations', href: '/astrology-interpretations' }, { label: planetName, href: `/astrology-planets/${planetSlug.replace('-', '_')}#signs` }, { label: isSign ? signOrHouse : `${ord} house` }]}
              disc={[pDisc, isSign ? { color: GROUP_COLOR[el], icon: signIcon(signOrHouse) } : { color: '#C9CFEA', text: String(houseNum) }]}
              kicker="Interpretation"
              title={`${planetName} in ${where}`}
            />

            {/* At a glance (12/8): facts a reader wants, not the title again. */}
            <Facts items={facts} />

            {paragraphs.length ? <Prose text={paragraphs.join('\n\n')} /> : null}

            {/* Then the reader's own (owner 1/2/2027): the first chart link used to be six phone screens down. */}
            {isSign
              ? <PlanetBirthday key={canonicalPath} planetKey={planetKey} planetName={planetName} planetSlug={planetSlug} sign={signOrHouse} />
              : <AskNext title={`Which house is your ${planetName} in?`} text="Your birth time and place decide it. Make your chart and we’ll show you." href="/birth-chart?ref=interp-house" button="Make my chart" />}

            {/* Famous people up top (12/8): the library's signature, right under the reading. */}
            <People title={`Famous people with ${planetName} in ${where}`} people={people ?? []} />

            {combinedInterpretations && combinedInterpretations.length > 0 ? (
              <section className="lsec">
                <h2>{planetName} in {signOrHouse} by house</h2>
                <p className="lede">The house shows where in life {the} in {signOrHouse} plays out. Open one to read it.</p>
                {combinedInterpretations.map(ci => (
                  <Fold key={ci.house} title={`In the ${ordinalOf(ci.house)} house`} sub={HOUSE_KEYS[ci.house]} disc={houseDisc(ci.house)}>
                    {ci.text.replace(/\r\n/g, '\n').split('\n\n').filter(p => p.trim()).map((p, i) => <p key={i}>{p.trim()}</p>)}
                  </Fold>
                ))}
              </section>
            ) : null}

            {!isSign && bySign && bySign.length > 0 ? (
              <section className="lsec">
                <h2>{planetName} in the {ord} house by sign</h2>
                <p className="lede">The sign shows how {the} works in {where}. Open yours to read it.</p>
                {bySign.map(b => (
                  <Fold key={b.sign} title={`${planetName} in ${b.sign}`} sub={SIGNS[b.sign]?.element} disc={{ color: GROUP_COLOR[SIGNS[b.sign]?.element ?? 'Fire'], icon: signIcon(b.sign) }}>
                    {b.text.replace(/\r\n/g, '\n').split('\n\n').filter(p => p.trim()).map((p, i) => <p key={i}>{p.trim()}</p>)}
                  </Fold>
                ))}
              </section>
            ) : null}

            <section className="lsec">
              <h2>{planetName} in other {isSign ? 'signs' : 'houses'}</h2>
              <TileGrid items={placeTiles} />
            </section>
            <section className="lsec">
              <h2>Other planets in {where}</h2>
              <TileGrid items={planetTiles} />
            </section>

            <NextLinks links={[
              { href: '/birth-chart?ref=interp-next', title: `Where is your ${planetName}?`, sub: 'Your free chart shows its sign, its house and what both mean for you.' },
              ...(planetName === 'Saturn' ? [{ href: '/calculators/saturn-return', title: 'When is your Saturn return?', sub: 'Your exact dates, from your birth date.' }] : []),
              { href: '/astrology-interpretations', title: 'Interpretation library', sub: 'Any planet in any sign or house.' },
            ]} />
            <PrevNext prev={step(-1)} next={step(1)} />
          </div></main>
        )
      })()}
    </>
  )
}
