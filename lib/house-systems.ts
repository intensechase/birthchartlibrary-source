import { ASC, BODIES, CUSPS } from '@/lib/birth-sky'
import { houseAt, widthOf } from '@/lib/house-sky'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES, houseColor, ordinal } from '@/lib/redesign/astro'

// Lesson 16, "House systems" (owner 12/30): Frida Kahlo's chart cut three ways, and the still pictures in the text. Numbers only;
// check with scripts/check-house-systems.ts.
const mod = (x: number) => ((x % 360) + 360) % 360
const f = (n: number) => Math.round(n * 10) / 10
const even = (start: number) => [0, ...Array.from({ length: 12 }, (_, i) => mod(start + 30 * i))]
export type SystemId = 'P' | 'E' | 'W'
export const SYSTEMS: { id: SystemId; name: string; cusps: number[] }[] = [
  { id: 'P', name: 'Placidus', cusps: CUSPS },
  { id: 'E', name: 'Equal', cusps: even(ASC) },
  { id: 'W', name: 'Whole Sign', cusps: even(Math.floor(ASC / 30) * 30) },
]
export const cuspsOf = (id: SystemId) => SYSTEMS.find(s => s.id === id)!.cusps
export const houseBy = (id: SystemId, planet: string) => houseAt(cuspsOf(id), BODIES.find(b => b.id === planet)!.lon)
/** Planets that are in a different house than in Placidus. */
export const movedBy = (id: SystemId) => BODIES.filter(b => houseBy(id, b.id) !== houseBy('P', b.id)).map(b => b.id)
/** House lines part of the way from one set to another, each going the short way around. */
export const between = (a: number[], b: number[], k: number) => a.map((x, i) => (i ? mod(x + (mod(b[i] - x + 180) - 180) * k) : 0))

// Where each disc is drawn: nudged so they don't overlap, never across a line in any of the three systems (tested).
export const PLACE: Record<string, [number, number]> = {
  SUN: [104, 93], MOON: [57, 121], MERCURY: [126.3, 121], VENUS: [88, 93], MARS: [286, 118],
  JUPITER: [110.5, 121], SATURN: [356, 118], URANUS: [277, 91], NEPTUNE: [97, 121], PLUTO: [83.8, 121],
}

/** A place on the wheel, rising degree at the left. */
export const wheelAt = (lon: number, r: number): [number, number] => {
  const a = ((180 + lon - ASC) * Math.PI) / 180
  return [f(180 + r * Math.cos(a)), f(180 - r * Math.sin(a))]
}
export const wheelSlice = (a: number, b: number, r: number, R: number) =>
  `M${wheelAt(a, R).join(' ')}A${R} ${R} 0 0 0 ${wheelAt(b, R).join(' ')}L${wheelAt(b, r).join(' ')}A${r} ${r} 0 0 1 ${wheelAt(a, r).join(' ')}Z`

const DARK = '#12162E'
const signColor = (i: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[i]]]
const glyph = (id: string, x: number, y: number, s: number) =>
  `<svg x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${DARK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id.toLowerCase()}"></use></svg>`

/** A small wheel for the list: the signs outside, the 1st house lit, and the lines of one system. */
export function smallWheel(id: SystemId): string {
  const c = cuspsOf(id)
  return `<svg class="rcmini" viewBox="0 0 360 360" aria-hidden="true">${SIGN_NAMES.map((_, i) => `<path d="${wheelSlice(i * 30, i * 30 + 30, 132, 176)}" fill="${signColor(i)}" fill-opacity=".55" stroke="${DARK}" stroke-width="4"/>`).join('')}${
    c.slice(1).map((x, i) => `<path d="${wheelSlice(x, x + widthOf(c, i + 1), 40, 124)}" fill="${i ? '#2E3663' : houseColor(1)}" stroke="${DARK}" stroke-width="6"/>`).join('')}</svg>`
}

const FROM = 48, TO = 152
const X = (lon: number) => 4 + ((lon - FROM) * 352) / (TO - FROM)
const SPOT: Record<string, [number, number]> = { MOON: [0, 86], PLUTO: [-4, 60], VENUS: [3, 90], NEPTUNE: [-8, 60], SUN: [0, 92], JUPITER: [4, 60], MERCURY: [0, 86] }
/** Part of her chart laid flat, with one planet followed down through the three systems. */
export function flatChart(planet: string): string {
  const lon = BODIES.find(b => b.id === planet)!.lon, x = f(X(lon))
  let o = ''
  for (let s = 1; s <= 5; s++) {
    const a = Math.max(FROM, s * 30), b = Math.min(TO, s * 30 + 30)
    o += `<rect x="${f(X(a))}" y="4" width="${f(X(b) - X(a) - 2)}" height="30" rx="6" fill="${signColor(s)}" opacity="${Math.floor(lon / 30) === s ? 0.95 : 0.4}"/>${b - a > 8 ? glyph(SIGN_NAMES[s], (X(a) + X(b)) / 2, 19, 20) : ''}`
  }
  SYSTEMS.forEach(({ id, name, cusps }, r) => {
    const y = 142 + r * 66
    o += `<text x="4" y="${y - 8}" font-size="15.5" fill="#A3AACB">${name}</text>`
    for (let h = 1; h <= 12; h++) {
      const a = Math.max(FROM, cusps[h]), b = Math.min(TO, cusps[h] + widthOf(cusps, h)), on = houseBy(id, planet) === h
      if (cusps[h] > TO || b <= a) continue
      o += `<rect x="${f(X(a))}" y="${y}" width="${f(X(b) - X(a) - 2)}" height="32" rx="6" fill="${houseColor(h)}" opacity="${on ? 0.95 : 0.28}"/>`
      if (b - a > 7) o += `<text x="${f((X(a) + X(b)) / 2)}" y="${y + 22}" text-anchor="middle" font-size="17" font-weight="700" fill="${on ? DARK : '#EEF0FA'}">${h}</text>`
    }
  })
  o += `<path d="M${x} 36V312" stroke="${DISC[planet]}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>`
  for (const id of [...Object.keys(SPOT).filter(p => p !== planet), planet]) {
    const px = f(X(BODIES.find(b => b.id === id)!.lon) + SPOT[id][0]), on = id === planet, r = on ? 17 : 14
    o += `<g opacity="${on ? 1 : 0.6}"><circle cx="${px}" cy="${SPOT[id][1]}" r="${r}" fill="${DISC[id]}"/>${glyph(id, px, SPOT[id][1], f(r * 1.35))}</g>`
  }
  const name = BODIES.find(b => b.id === planet)!.name
  return `<svg viewBox="0 0 360 316" role="img" font-family="inherit" aria-label="${name}: ${SYSTEMS.map(s => `${ordinal(houseBy(s.id, planet))} house in ${s.name}`).join(', ')}">${o}</svg>`
}
