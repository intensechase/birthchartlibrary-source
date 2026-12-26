// Small astrology constants the redesigned pages share. Safe to import in the
// browser: no interpretation text lives here (that stays in getStaticProps,
// see lib/redesign/celeb-view.ts and the 10/25 chunk lesson).
import type { IconName } from '@/lib/icons/paths'

export const SIGN_NAMES = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const
export type SignName = (typeof SIGN_NAMES)[number]
export type Element = 'Fire' | 'Earth' | 'Air' | 'Water'
export type Mode = 'Cardinal' | 'Fixed' | 'Mutable'

export const ELEMENT_OF: Record<string, Element> = {
  Aries: 'Fire', Leo: 'Fire', Sagittarius: 'Fire',
  Taurus: 'Earth', Virgo: 'Earth', Capricorn: 'Earth',
  Gemini: 'Air', Libra: 'Air', Aquarius: 'Air',
  Cancer: 'Water', Scorpio: 'Water', Pisces: 'Water',
}
export const MODE_OF: Record<string, Mode> = {
  Aries: 'Cardinal', Cancer: 'Cardinal', Libra: 'Cardinal', Capricorn: 'Cardinal',
  Taurus: 'Fixed', Leo: 'Fixed', Scorpio: 'Fixed', Aquarius: 'Fixed',
  Gemini: 'Mutable', Virgo: 'Mutable', Sagittarius: 'Mutable', Pisces: 'Mutable',
}

// Element colours mark signs only (Icon and colour system board).
export const ELEMENT_CLASS: Record<Element, string> = {
  Fire: 'text-rd-fire', Earth: 'text-rd-earth', Air: 'text-rd-air', Water: 'text-rd-water',
}

// Feature disc colours: only on big standalone discs (hero chips, card heads,
// switcher, sky diagram). Rows use one soft ink.
export const DISC: Record<string, string> = {
  SUN: '#F4C04E', MOON: '#D4DCEB', MERCURY: '#9EE2B5', VENUS: '#F2A7B8', MARS: '#F0705A',
  JUPITER: '#E8A35C', SATURN: '#C2AE93', URANUS: '#4DD6E8', NEPTUNE: '#8C8FF7',
  PLUTO: '#C38BE8', NORTH_NODE: '#C3CBFF', CHIRON: '#D6DC7A', RISING: '#C3CBFF',
}
// House discs (owner 12/9, "lit coin"): a house wears the element color of its sign. On a chart
// that is the sign on the cusp; on library pages, its natural sign (1st Aries fire, 2nd Taurus earth,
// 3rd Gemini air, 4th Cancer water, and around again).
// Signs that sit wholly inside a house with no cusp of their own ("intercepted"): common with
// Placidus far from the equator (owner 12/9, McCartney: Pisces on the 6th and 7th, Capricorn inside
// the 4th). cusps is 1-indexed longitudes; returns sign names in zodiac order.
export function interceptedIn(cusps: number[], h: number): string[] {
  const a = Math.floor((((cusps[h] % 360) + 360) % 360) / 30), b = Math.floor((((cusps[h === 12 ? 1 : h + 1] % 360) + 360) % 360) / 30)
  const out: string[] = []
  if (a === b) return out // next house starts in the same sign: nothing is skipped
  for (let i = (a + 1) % 12; i !== b; i = (i + 1) % 12) out.push(SIGN_NAMES[i])
  return out
}
export const houseElement = (h: number) => (['Fire', 'Earth', 'Air', 'Water'] as const)[(h - 1) % 4]
export const houseColor = (h: number, sign?: string) => GROUP_COLOR[sign ? ELEMENT_OF[sign] : houseElement(h)]
export const houseDisc = (h: number, sign?: string) => ({ color: houseColor(h, sign), text: String(h), house: h })
export const GROUP_COLOR: Record<string, string> = {
  Fire: '#FF8A65', Earth: '#8FCB8F', Air: '#F2D16B', Water: '#5FA8F0',
  Cardinal: '#C3CBFF', Fixed: '#8E9BF0', Mutable: '#5F6CC8', Active: '#C3CBFF', Receptive: '#6E7BD9',
}

// The bodies the page shows, in reading order. Lilith is left out (not in the model).
export const BODY_ORDER = [
  'SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN',
  'URANUS', 'NEPTUNE', 'PLUTO', 'NORTH_NODE', 'CHIRON',
] as const
export const TEN = BODY_ORDER.slice(0, 10) as readonly string[]

export const BODY_NAME: Record<string, string> = {
  SUN: 'Sun', MOON: 'Moon', MERCURY: 'Mercury', VENUS: 'Venus', MARS: 'Mars', JUPITER: 'Jupiter',
  SATURN: 'Saturn', URANUS: 'Uranus', NEPTUNE: 'Neptune', PLUTO: 'Pluto',
  NORTH_NODE: 'North Node', CHIRON: 'Chiron', RISING: 'Rising',
}
export const BODY_ICON: Record<string, IconName> = {
  SUN: 'sun', MOON: 'moon', MERCURY: 'mercury', VENUS: 'venus', MARS: 'mars', JUPITER: 'jupiter',
  SATURN: 'saturn', URANUS: 'uranus', NEPTUNE: 'neptune', PLUTO: 'pluto',
  NORTH_NODE: 'north-node', CHIRON: 'chiron', RISING: 'ascendant',
}
// Card keys in links (?card=moon, ?card=north-node)
export const bodySlug = (id: string) => id.toLowerCase().replace('_', '-')

// The order a chart is read in: Sun, Moon, Rising, then the rest, with the Midheaven last. The full-size wheel and the
// cards' Next button share it (owner 12/26), so the two never disagree.
export const READING_ORDER: readonly string[] = ['SUN', 'MOON', 'RISING', ...BODY_ORDER.slice(2), 'MIDHEAVEN']
/** The card to read after this one: the planets, then the houses. null = not in the order (an aspect, a sign), or the last. */
export function nextCard(key: string, has: (key: string) => boolean): string | null {
  const keys = [...READING_ORDER.map(bodySlug), ...Array.from({ length: 12 }, (_, i) => `house-${i + 1}`)].filter(has)
  const at = keys.indexOf(key)
  return at < 0 ? null : keys[at + 1] ?? null
}

export function signIcon(sign: string): IconName {
  return sign.toLowerCase() as IconName
}

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'
  return n + s
}

// "12°" or, with exact on, "12°27′"
export function degText(signDegree: number, exact: boolean): string {
  const w = Math.floor(signDegree)
  if (!exact) return `${w}°`
  return `${w}°${String(Math.floor((signDegree - w) * 60)).padStart(2, '0')}′`
}

// A short line per body, in the same style as HOUSE_KEYS (planet index cards).
export const BODY_KEYS: Record<string, string> = {
  SUN: 'identity, will, vitality', MOON: 'feelings, needs, home', MERCURY: 'thinking, speech, learning',
  VENUS: 'love, values, pleasure', MARS: 'drive, desire, courage', JUPITER: 'growth, faith, generosity',
  SATURN: 'limits, duty, maturity', URANUS: 'change, freedom, surprise', NEPTUNE: 'dreams, ideals, intuition',
  PLUTO: 'power, depth, rebirth', NORTH_NODE: 'direction, purpose, the unfamiliar', CHIRON: 'old wounds, healing, teaching',
}
export const HOUSE_KEYS = [
  '', 'self, body, first impressions', 'money, values, belongings', 'siblings, speech, short trips',
  'home, family, roots', 'creativity, romance, play', 'work, health, daily routine',
  'partners, marriage, rivals', 'shared money, intimacy, change', 'travel, belief, learning',
  'career, reputation, public life', 'friends, groups, hopes', 'solitude, the hidden, endings',
]

// ---------- Whole Sign houses (12/9 switch; docs/site/2026-12-09-house-system-switch-plan.md) ----------
// True when every cusp sits on 0° of a sign (the far-north fallback in calculate.ts is already Whole Sign).
// Cusps may be indexed 1 to 12 (13 long, index 0 unused) or 0 to 11.
export function isWholeSignCusps(cusps: number[]): boolean {
  const list = cusps.length === 13 ? cusps.slice(1) : cusps
  return list.every(c => { const r = ((c % 30) + 30) % 30; return r < 1e-6 || 30 - r < 1e-6 })
}
// The same chart in Whole Sign houses: the rising sign is the 1st house, each next sign the next house.
export function toWholeSign<T extends { ascendant: number; houseCusps?: number[]; planets: { longitude: number; house: number }[] }>(chart: T): T {
  const norm = (x: number) => ((x % 360) + 360) % 360
  const ascSign = Math.floor(norm(chart.ascendant) / 30)
  const houseCusps = [0, ...Array.from({ length: 12 }, (_, i) => ((ascSign + i) % 12) * 30)]
  const planets = chart.planets.map(p => ({ ...p, house: ((Math.floor(norm(p.longitude) / 30) - ascSign + 12) % 12) + 1 }))
  return { ...chart, houseCusps, planets }
}
