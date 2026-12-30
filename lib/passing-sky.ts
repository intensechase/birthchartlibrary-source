import { DISC } from '@/lib/redesign/astro'
import { DAY, EARTH, RETROS, around, mercuryAt, mod, past, type Retro } from '@/lib/mercury-sky'

// Lesson 24, "Retrograde planets": Mars, which we pass, and Mercury, which passes us, seen from above. Same orbits and
// engine dates as lesson 38 (lib/mercury-sky.ts); `npx tsx scripts/check-mercury-sky.ts` compares them with the engine.
const RAD = Math.PI / 180
const MARS = [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]]
export const MARS_RETRO: Retro = { from: Date.parse('2027-01-10T13:01Z'), start: 160.43, to: Date.parse('2027-04-01T14:09Z'), end: 140.93 }
type XY = [number, number]
const sub = (a: XY, b: XY): XY => [a[0] - b[0], a[1] - b[1]]
const ahead = ([x, y]: XY) => mod(Math.atan2(y, x) / RAD)
export const marsLon = (ms: number) => ahead(sub(around(MARS, ms), around(EARTH, ms)))

export type Who = 'MARS' | 'MERCURY'
export interface Pass { who: Who; name: string; retro: Retro; lo: number; hi: number; middle: number; lon: (ms: number) => number; spot: (ms: number) => XY; earth: (ms: number) => XY; sun: XY; ring: XY[]; path: XY[] }
/** One pass, turned so that we always look up the picture at the planet. `size`: Earth to Sun in the drawing. `y`: Earth's height halfway through. */
function pass(who: Who, name: string, retro: Retro, days: number, size: number, y: number, year: number): Pass {
  const half = (retro.from + retro.to) / 2, middle = mod(retro.start + past(retro.end, retro.start) / 2), turn = Math.PI / 2 - middle * RAD
  const spin = ([x, z]: XY): XY => [x * Math.cos(turn) - z * Math.sin(turn), x * Math.sin(turn) + z * Math.cos(turn)]
  const home = spin(around(EARTH, half)), draw = (p: XY): XY => { const [a, b] = sub(spin(p), home); return [180 + a * size, y - b * size] }
  // Mercury's place is asked for from the Earth, so add the Earth back.
  const real = (ms: number): XY => {
    if (who === 'MARS') return around(MARS, ms)
    const s = mercuryAt(ms), e = around(EARTH, ms)
    return [e[0] + s.far * Math.cos(s.lon * RAD), e[1] + s.far * Math.sin(s.lon * RAD)]
  }
  const loop = (at: (ms: number) => XY, n: number) => Array.from({ length: 72 }, (_, i) => draw(at(half + i * n * DAY / 72)))
  return {
    who, name, retro, middle, lo: retro.from - days * DAY, hi: retro.to + days * DAY,
    lon: ms => (who === 'MARS' ? marsLon(ms) : mercuryAt(ms).lon),
    spot: ms => draw(real(ms)), earth: ms => draw(around(EARTH, ms)), sun: draw([0, 0]), ring: loop(real, year), path: loop(ms => around(EARTH, ms), 365.26),
  }
}
export const PASSES: Record<Who, Pass> = {
  MARS: pass('MARS', 'Mars', MARS_RETRO, 36, 82, 162, 686.98),
  MERCURY: pass('MERCURY', 'Mercury', RETROS[1], 14, 112, 244, 87.97),
}

// When each planet is retrograde in 2027 and 2028, from the site's engine (12/30/2026).
export const LANES: Record<string, [string, string][]> = {
  MERCURY: [['2027-02-09', '2027-03-03'], ['2027-06-10', '2027-07-04'], ['2027-10-07', '2027-10-28'], ['2028-01-24', '2028-02-14'], ['2028-05-21', '2028-06-14'], ['2028-09-19', '2028-10-11']],
  VENUS: [['2028-05-10', '2028-06-22']],
  MARS: [['2027-01-10', '2027-04-01']],
  JUPITER: [['2026-12-13', '2027-04-13'], ['2028-01-12', '2028-05-13']],
  SATURN: [['2027-08-09', '2027-12-24'], ['2028-08-22', '2029-01-05']],
  URANUS: [['2026-09-10', '2027-02-08'], ['2027-09-15', '2028-02-12'], ['2028-09-19', '2029-02-16']],
  NEPTUNE: [['2027-07-09', '2027-12-15'], ['2028-07-11', '2028-12-16']],
  PLUTO: [['2027-05-08', '2027-10-18'], ['2028-05-09', '2028-10-19']],
}
/** The still picture over the list of how often: two years, one row a planet, by name. */
export function lanes(): string {
  const lo = Date.UTC(2027, 0, 1), hi = Date.UTC(2029, 0, 1), L = 78, W = 276, H = 30
  const x = (d: string) => Math.round((L + (Math.min(hi, Math.max(lo, Date.parse(d))) - lo) / (hi - lo) * W) * 10) / 10
  // The line between the years goes behind the bright stretches, or one that crosses New Year looks like two.
  const names = Object.keys(LANES).map((p, i) => {
    const y = 42 + i * H
    return `<text x="6" y="${y + 5}" fill="#E6E9F5" font-size="15">${p[0]}${p.slice(1).toLowerCase()}</text><rect x="${L}" y="${y - 9}" width="${W}" height="18" rx="5" fill="#252C58"/>`
  }).join('')
  const rows = Object.entries(LANES).map(([p, spans], i) => spans.map(([a, b]) => `<rect x="${x(a)}" y="${33 + i * H}" width="${Math.round((x(b) - x(a)) * 10) / 10}" height="18" rx="4" fill="${DISC[p]}"/>`).join('')).join('')
  const year = (n: number, at: number) => `<text x="${at}" y="20" text-anchor="middle" fill="#A3AACB" font-size="15">${n}</text>`
  return `<figure class="rcpic mrfold"><svg viewBox="0 0 360 272" role="img" aria-label="When each planet is retrograde in 2027 and 2028. Mercury has six short stretches, Venus and Mars one each, and the slower planets a long one every year." font-family="inherit"><rect width="360" height="272" rx="16" fill="#171C3A"/>${names}<path d="M${L + W / 2} 10V262" stroke="#0F1328" stroke-width="3"/>${rows}${year(2027, L + W / 4)}${year(2028, L + W * 3 / 4)}</svg><figcaption>The bright stretches are when each planet is retrograde.</figcaption></figure>`
}
