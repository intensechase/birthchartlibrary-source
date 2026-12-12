import type { BirthChartData, PlanetName } from './calculate'
import type { CompareTexts } from '@/lib/content/compare-texts'
import { conjunctionPolarity } from './synastry-score'

export type AspectType = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition'
export type RelationshipType = 'romantic' | 'friendship' | 'work' | 'family' | 'siblings' | 'rivals'

export interface SynastryAspect {
  planet1: PlanetName   // Person A
  planet2: PlanetName   // Person B
  aspectType: AspectType
  orb: number           // degrees from exact
  mixed?: boolean       // a conjunction Lilly calls neither way: strong, could go either way
  within?: number       // a birth time is not known: how far from exact at most, all day
  isHarmonic: boolean   // trine/sextile true, square/opposition false; a conjunction by Lilly's rule for the pair (synastry-score.ts)
  interpretation: string
}

const ASPECTS: { type: AspectType; angle: number; orb: number; harmonic: boolean }[] = [
  { type: 'conjunction',  angle: 0,   orb: 8, harmonic: true  },
  { type: 'sextile',      angle: 60,  orb: 4, harmonic: true  },
  { type: 'square',       angle: 90,  orb: 6, harmonic: false },
  { type: 'trine',        angle: 120, orb: 6, harmonic: true  },
  { type: 'opposition',   angle: 180, orb: 8, harmonic: false },
]

// Planets included in synastry (skip generational outer planets + nodes)
const SYNASTRY_PLANETS: PlanetName[] = [
  'SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN',
]

// Planet weights per relationship type — higher = more important in sorting
const RELATIONSHIP_WEIGHTS: Record<RelationshipType, Partial<Record<PlanetName, number>>> = {
  romantic:   { VENUS: 2.5, MARS: 2.0, MOON: 2.0, SUN: 1.5, SATURN: 1.0, MERCURY: 0.8, JUPITER: 0.7 },
  friendship: { MERCURY: 2.5, MOON: 2.0, VENUS: 1.8, JUPITER: 1.8, SUN: 1.5, SATURN: 1.0, MARS: 0.8 },
  work:       { SATURN: 2.5, MERCURY: 2.0, SUN: 2.0, MARS: 1.5, JUPITER: 1.3, MOON: 0.8, VENUS: 0.7 },
  family:     { MOON: 2.5, SATURN: 2.0, SUN: 1.8, MERCURY: 1.0, MARS: 0.8, VENUS: 0.7, JUPITER: 0.7 },
  siblings:   { MERCURY: 2.5, MOON: 2.0, MARS: 1.8, SUN: 1.5, SATURN: 1.2, JUPITER: 1.0, VENUS: 0.8 },
  rivals:     { MARS: 2.5, SATURN: 1.8, SUN: 1.8, MERCURY: 1.0, MOON: 0.7, VENUS: 0.5, JUPITER: 0.5 },
}

function pairWeight(p1: PlanetName, p2: PlanetName, type: RelationshipType): number {
  const w = RELATIONSHIP_WEIGHTS[type]
  return (w[p1] ?? 1.0) * (w[p2] ?? 1.0)
}

// The texts live in site_texts (lib/content/compare-texts.ts, moved from code 12/11).
function getInterpretation(texts: CompareTexts, p1: PlanetName, p2: PlanetName, aspectType: AspectType): string {
  // Full texts written per aspect (hook + paragraphs) win; the short pair texts
  // below are the fallback until every pair has its own.
  const full = texts.synastry.get([p1, p2].sort().join('-'))?.[aspectType]
  if (full) return full
  const key1 = `${p1}-${p2}`
  const key2 = `${p2}-${p1}`
  const interp = texts.short.get(key1) || texts.short.get(key2)

  if (!interp) {
    const harmonic = ['conjunction', 'trine', 'sextile'].includes(aspectType)
    if (aspectType === 'conjunction') return `${p1.charAt(0) + p1.slice(1).toLowerCase()} and ${p2.charAt(0) + p2.slice(1).toLowerCase()} merge their energies in a significant point of contact.`
    return harmonic
      ? `A flowing connection between these two energies that tends to support each other naturally.`
      : `A dynamic tension between these two energies that calls for conscious navigation.`
  }

  if (aspectType === 'conjunction') return interp.conjunction
  const isHarmonic = ['trine', 'sextile'].includes(aspectType)
  return isHarmonic ? interp.harmony : interp.tension
}

function angularDiff(lon1: number, lon2: number): number {
  let diff = Math.abs(lon1 - lon2) % 360
  if (diff > 180) diff = 360 - diff
  return diff
}

export function computeSynastryAspects(
  texts: CompareTexts,
  chartA: BirthChartData,
  chartB: BirthChartData,
  relationshipType: RelationshipType = 'romantic',
  day: { dayA?: BirthChartData[]; dayB?: BirthChartData[] } = {},
): SynastryAspect[] {
  const aspects: SynastryAspect[] = []

  const planetsA = chartA.planets.filter(p => SYNASTRY_PLANETS.includes(p.planet))
  const planetsB = chartB.planets.filter(p => SYNASTRY_PLANETS.includes(p.planet))

  for (const pA of planetsA) {
    for (const pB of planetsB) {
      const diff = angularDiff(pA.longitude, pB.longitude)
      for (const aspect of ASPECTS) {
        const orb = Math.abs(diff - aspect.angle)
        if (orb <= aspect.orb) {
          // No birth time: only what is in orb all day, and by how much at most.
          const orbs = (day.dayA ?? [chartA]).flatMap(x => (day.dayB ?? [chartB]).map(y => {
            const a = x.planets.find(p => p.planet === pA.planet)!, b = y.planets.find(p => p.planet === pB.planet)!
            return Math.abs(angularDiff(a.longitude, b.longitude) - aspect.angle)
          }))
          const most = Math.max(...orbs), least = Math.min(...orbs)
          if (most > aspect.orb) break
          const polarity = aspect.type === 'conjunction' ? conjunctionPolarity(pA.planet as never, pB.planet as never, relationshipType) : null
          aspects.push({
            ...(polarity === 0 ? { mixed: true } : {}),
            ...((day.dayA || day.dayB) && most - least > 0.2 ? { within: Math.ceil(most) } : {}),
            planet1: pA.planet,
            planet2: pB.planet,
            aspectType: aspect.type,
            orb: Math.round(orb * 10) / 10,
            isHarmonic: polarity !== null ? polarity >= 0 : aspect.harmonic,
            interpretation: getInterpretation(texts, pA.planet, pB.planet, aspect.type),
          })
          break // only one aspect per planet pair
        }
      }
    }
  }

  // Sort by relationship-type-weighted importance, then by orb tightness
  aspects.sort((a, b) => {
    const wA = pairWeight(a.planet1, a.planet2, relationshipType)
    const wB = pairWeight(b.planet1, b.planet2, relationshipType)
    if (wB !== wA) return wB - wA
    return a.orb - b.orb
  })

  // The same pair can meet both ways (A's Venus trine B's Mars and A's Mars
  // trine B's Venus). Print the text once; the repeat keeps its hook and points up.
  const seen = new Set<string>()
  for (const a of aspects) {
    if (seen.has(a.interpretation)) {
      const blocks = a.interpretation.split('\n\n')
      a.interpretation = blocks.length > 1
        ? `${blocks[0]}\n\n${REVERSED}`
        : REVERSED
    } else seen.add(a.interpretation)
  }

  return aspects
}

const REVERSED = 'The same pairing appears above with the roles reversed. Everything said there applies here too, with the two people trading parts.'

// Symbols live in a small module so client pages don't bundle the texts.
export { ASPECT_SYMBOLS, PLANET_SYMBOLS } from './synastry-symbols'
