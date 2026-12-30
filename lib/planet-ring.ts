import { BODIES } from '@/lib/birth-sky'
import { DISC } from '@/lib/redesign/astro'

// Lesson 13, "The planets" (owner 12/30): the ten planets around you, on Frida Kahlo's birthday. Numbers only, no ephemeris in the browser.
export interface RingPlanet { id: string; name: string; lon: number; sign: string; around: string; whose: string }
const FAST = 'One of the fast ones, so its sign is personal to you.'
const MID = 'Slower. You share its sign with many people your age.'
const SLOW = 'Very slow. You share its sign with most people your age.'
// Time in one sign, first arrival to first arrival: the site's engine, 1900 to 2060 (Pluto: 1822 to 2067, one whole trip). Order: the page's own list, fast five first.
const PACE: [string, string, string, string][] = [
  ['SUN', 'one month', 'one year', FAST],
  ['MOON', 'two or three days', '27 days', FAST],
  ['MERCURY', 'about three weeks, longer when it\u2019s retrograde', 'about a year', FAST],
  ['VENUS', 'about a month, longer when it\u2019s retrograde', 'about a year', FAST],
  ['MARS', 'six or seven weeks, longer when it\u2019s retrograde', 'about two years', FAST],
  ['JUPITER', 'about a year', '12 years', MID],
  ['SATURN', 'two or three years', '29 years', MID],
  ['URANUS', 'about seven years', '84 years', SLOW],
  ['NEPTUNE', 'about 14 years', '165 years', SLOW],
  ['PLUTO', '12 to 30 years', '248 years', SLOW],
]
export const RING: RingPlanet[] = PACE.map(([id, sign, around, whose]) => { const b = BODIES.find(x => x.id === id)!; return { id, name: b.name, lon: b.lon, sign, around, whose } })
/** Fastest on the inside, slowest on the outside. */
export const BY_SPEED = ['MOON', 'MERCURY', 'VENUS', 'SUN', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO']

const rnd = (n: number) => Math.round(n * 10) / 10
export const track = (id: string) => rnd(30 + BY_SPEED.indexOf(id) * 12.2)
/** A place on the ring. Aries starts at the left and the signs run counterclockwise, as in a chart. */
export const spot = (lon: number, r: number): [number, number] => { const a = (180 + lon) * Math.PI / 180; return [rnd(180 + Math.cos(a) * r), rnd(180 - Math.sin(a) * r)] }
/** The planet drawn nearest to a tap. */
export function nearest(x: number, y: number): string {
  const far = (p: RingPlanet) => { const [a, b] = spot(p.lon, track(p.id)); return Math.hypot(a - x, b - y) }
  return RING.reduce((m, p) => (far(p) < far(m) ? p : m)).id
}

/** Signs each planet was in between July 6, 1907 and July 6, 1908, from the engine; `npx tsx scripts/check-planet-ring.ts` compares them. */
export const VISITED: Record<string, number> = { SUN: 12, MOON: 12, MERCURY: 12, VENUS: 12, MARS: 7, JUPITER: 2, SATURN: 2, URANUS: 1, NEPTUNE: 1, PLUTO: 1 }
/** The still beside "The fast ones are yours": one row a planet, one box a sign. */
export function yearOfSigns(): string {
  const L = 78, W = 20, H = 28
  const rows = RING.map((p, i) => {
    const y = 12 + i * H + (i > 4 ? 10 : 0), n = VISITED[p.id]
    return `<text x="8" y="${y + 15}" fill="#E6E9F5" font-size="15">${p.name}</text>${Array.from({ length: 12 }, (_, k) => `<rect x="${L + k * W}" y="${y}" width="${W - 3}" height="20" rx="4" fill="${k < n ? DISC[p.id] : '#252C58'}"/>`).join('')}<text x="350" y="${y + 15}" text-anchor="end" fill="${n > 6 ? '#E6E9F5' : '#A3AACB'}" font-size="15" font-weight="700">${n}</text>`
  }).join('')
  return `<svg viewBox="0 0 360 306" role="img" aria-label="Signs visited in one year: ${RING.map(p => `${p.name} ${VISITED[p.id]}`).join(', ')}" font-family="inherit"><rect width="360" height="306" rx="16" fill="#171C3A"/>${rows}</svg>`
}
