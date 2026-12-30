import { DISC, GROUP_COLOR } from '@/lib/redesign/astro'

// Lesson 27: Beyoncé's ten planets (born September 4, 1981, 9:47 p.m., Houston, rated AA), from the site's engine, 12/30:
// place in the zodiac and house. Checked against the birth moment with _bcl-reference/mockups/stell27-check.ts.
export const PLANETS: [id: string, lon: number, house: number][] = [
  ['MARS', 121.93, 4], ['SUN', 162.46, 5], ['MERCURY', 183.28, 6], ['SATURN', 189.11, 6], ['JUPITER', 192.49, 6],
  ['VENUS', 200.8, 6], ['PLUTO', 202.67, 6], ['URANUS', 236.48, 7], ['MOON', 236.73, 7], ['NEPTUNE', 262.09, 8],
]
export type By = 'sign' | 'house'
/** Column (0 to 11) and height in it (0 is the bottom) for each planet. */
export function stacks(by: By): Record<string, [col: number, up: number]> {
  const n: Record<number, number> = {}
  return Object.fromEntries(PLANETS.map(([id, lon, house]) => {
    const c = by === 'sign' ? Math.floor(lon / 30) : house - 1
    n[c] = (n[c] ?? 0) + 1
    return [id, [c, n[c] - 1]]
  }))
}
/** The five in one place, bottom of the stack first. */
export const FIVE = ['MERCURY', 'SATURN', 'JUPITER', 'VENUS', 'PLUTO']

const glyph = (id: string, x: number, y: number, s: number) =>
  `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id.toLowerCase()}"></use></svg>`
// The article's own example: Sun, Mercury, and Venus in Scorpio at 3, 6, and 9 degrees, or at 1, 14, and 28.
const strip = (name: string, at: number[]) => {
  const x = (d: number) => 20 + d * 10
  return `<div><b>${name}</b><svg viewBox="0 0 340 62" role="img" aria-label="Sun, Mercury, and Venus at ${at[0]}, ${at[1]}, and ${at[2]} degrees of Scorpio"><rect x="4" y="6" width="332" height="32" rx="16" fill="${GROUP_COLOR.Water}" fill-opacity=".22"/>${
    ['SUN', 'MERCURY', 'VENUS'].map((p, i) => `<circle cx="${x(at[i])}" cy="22" r="14" fill="${DISC[p]}"/>${glyph(p, x(at[i]), 22, 19)}<text x="${x(at[i])}" y="57" text-anchor="middle" font-size="15" fill="#A3AACB">${at[i]}\u00b0</text>`).join('')}</svg></div>`
}
export const closeOrWide = () => `<figure class="ststrip"><figcaption>Each bar is all 30 degrees of Scorpio, with the Sun, Mercury, and Venus in it.</figcaption>${strip('Close together', [3, 6, 9])}${strip('Spread out', [1, 14, 28])}</figure>`

// Libra in 1981: what three women share, and what is each one's own. All three birth times are rated AA.
export const WOMEN: { name: string; born: string; own: string[]; say: string }[] = [
  { name: 'Meghan Markle', born: 'August 4', own: ['MOON'], say: 'Her Moon' },
  { name: 'Beyonc\u00e9', born: 'September 4', own: ['MERCURY', 'VENUS'], say: 'Her Mercury and Venus' },
  { name: 'Serena Williams', born: 'September 26', own: ['SUN', 'MERCURY'], say: 'Her Sun and Mercury' },
]
const coin = (id: string) => `<span class="hcoin" style="background:${DISC[id]}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id.toLowerCase()}"></use></svg></span>`
const coins = (ids: string[]) => ids.map(coin).join('')
export const sharedAndOwn = () => `<figure class="stshare"><figcaption>It happened in 1981 too. These three were born within eight weeks of each other, and they all have Jupiter, Saturn, and Pluto in Libra. What else is in Libra is each one\u2019s own.</figcaption><ul><li class="sthd"><span>Shared</span><span>Her own</span></li>${
  WOMEN.map(w => `<li><p><b>${w.name}</b><small>${w.born}</small></p><span class="stsh">${coins(['JUPITER', 'SATURN', 'PLUTO'])}</span><span class="stown">${coins(w.own)}</span><small class="stsay">${w.say}</small></li>`).join('')}</ul></figure>`
