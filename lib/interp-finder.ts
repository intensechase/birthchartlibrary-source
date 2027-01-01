import { PLANET_KEYS, PLANET_SLUGS, SIGN_LIST } from '@/lib/constants'

// Lesson 21 (1/1/2027, version A with B as the still): the opening of every entry, and one chart's 24 on the shelf.
/** The first sentence or two of an entry: enough to say something, short enough for a card. */
export function opening(text: string): string {
  const parts = text.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["\u201d\u2019']*\s*/g) ?? [text]
  let out = ''
  for (const p of parts) {
    if (out.length >= 60 || (out.length >= 35 && out.length + p.trim().length > 150)) break
    out += p
  }
  return out.trim()
}

/** planet key -> its 12 signs, then its 12 houses */
export type Openings = Record<string, string[]>

export const entryHref = (planet: string, place: string | number) =>
  `/interpretations/${PLANET_SLUGS[planet]}-in-${typeof place === 'number' ? `house-${place}` : place.toLowerCase()}`

// Jennifer Lawrence, AA. scripts/check-interp-finder.ts compares these with her chart on the site.
export const HER_24: Record<string, [string, number]> = {
  SUN: ['Leo', 9], MOON: ['Gemini', 7], MERCURY: ['Virgo', 10], VENUS: ['Leo', 8], MARS: ['Taurus', 6], JUPITER: ['Cancer', 8],
  SATURN: ['Capricorn', 2], URANUS: ['Capricorn', 2], NEPTUNE: ['Capricorn', 2], PLUTO: ['Scorpio', 12], NORTH_NODE: ['Aquarius', 2], CHIRON: ['Cancer', 8],
}

/** One shelf a planet: 12 sign spines, a gap, 12 house spines. True where the chart uses that entry. */
export const shelf = () => PLANET_KEYS.map(id => {
  const [sign, house] = HER_24[id]
  return { id, lit: Array.from({ length: 24 }, (_, i) => i === SIGN_LIST.indexOf(sign as never) || i === 11 + house) }
})
