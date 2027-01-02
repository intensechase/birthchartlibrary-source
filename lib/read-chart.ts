import { ASC, BODIES, CUSPS } from '@/lib/birth-sky'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'

// Still pictures of a chart with one part lit up, for the "reading a chart" lessons (18 to 20, owner 12/29). Drawn as text,
// so a page needs no script for them. The dim chart is drawn once a page (chartBase) and reused; a picture adds only what it lights.
const f = (v: number) => Math.round(v * 10) / 10
const m360 = (x: number) => ((x % 360) + 360) % 360
export interface StillChart {
  id: string; who: string; asc: number; mc?: number; cusps: number[]
  /** Where each disc is drawn: [place in the zodiac, distance out]. Nudged so they don't overlap, never into another sign or house (tested). */
  place: Record<string, [number, number]>
  /** Height of the word "Rising", clear of the sign beside it. */
  riseY: number
}
export const FRIDA: StillChart = {
  id: 'fk', who: 'Frida Kahlo\u2019s birth chart', asc: ASC, cusps: CUSPS, riseY: 207,
  place: { SUN: [103.4, 113], MOON: [58, 113], MERCURY: [126.3, 113], VENUS: [86.5, 113], MARS: [286, 113], JUPITER: [113, 88], SATURN: [356.5, 113], URANUS: [277, 88], NEPTUNE: [96, 88], PLUTO: [78, 88] },
}
// Tom Hanks and Meryl Streep: cusps from the site's own engine (chart_data, 12/30).
export const HANKS: StillChart = {
  id: 'th', who: 'Tom Hanks\u2019s birth chart', asc: 171.76, mc: 80.69, riseY: 207,
  cusps: [0, 171.76, 197.62, 227.7, 260.69, 293.91, 324.67, 351.76, 17.62, 47.7, 80.69, 113.91, 144.67],
  place: { SUN: [107.5, 113], MOON: [130, 113], MERCURY: [96, 88], VENUS: [84, 113], MARS: [347.3, 113], JUPITER: [152, 88], SATURN: [236.5, 113], URANUS: [122, 88], NEPTUNE: [207.6, 113], PLUTO: [147, 113] },
}
export const STREEP: StillChart = {
  id: 'ms', who: 'Meryl Streep\u2019s birth chart', asc: 122.75, riseY: 164,
  cusps: [0, 122.75, 143.05, 167.64, 198.67, 235.35, 271.69, 302.75, 323.05, 347.64, 18.67, 55.35, 91.69],
  place: { SUN: [90.8, 113], MOON: [44.4, 113], MERCURY: [72, 113], VENUS: [108.4, 113], MARS: [67, 88], JUPITER: [300.5, 113], SATURN: [151.6, 113], URANUS: [90.8, 86], NEPTUNE: [192.4, 113], PLUTO: [134.9, 113] },
}
// Lesson 19's invented chart: only the four placements the text gives, with even houses.
export const INVENTED: StillChart = {
  id: 'ex', who: 'An invented birth chart', asc: 10, riseY: 164, cusps: [0, 10, 40, 70, 100, 130, 160, 190, 220, 250, 280, 310, 340],
  place: { SUN: [283, 113], MARS: [298, 113], MOON: [103, 113] },
}
const ALL = BODIES.map(b => b.id)
const SIGNS = [...SIGN_NAMES]
export interface Lit { planets?: string[]; signs?: string[]; house?: number | number[]; line?: [string, string, 'easy' | 'hard']; rising?: boolean; angles?: boolean; houses?: boolean; cap: string }
/** Lesson 18: what each of the ten steps lights in Frida's chart. */
export const LIT: Lit[] = [
  { rising: true, cap: 'Frida Kahlo was born July 6, 1907, at 8:30 a.m. in Coyoac\u00e1n, Mexico. The time gives us her rising sign and houses.' },
  { planets: ['SUN', 'MOON'], signs: ['Cancer', 'Taurus', 'Leo'], rising: true, cap: 'Frida\u2019s three: Sun in Cancer, Moon in Taurus, and Leo rising.' },
  { planets: ALL, signs: SIGNS, cap: 'Frida\u2019s ten planets: four in water, three in earth, two in air, and one in fire.' },
  { planets: ['MOON'], houses: true, house: 10, cap: 'The numbers are the houses. Frida\u2019s Moon is in the 10th.' },
  { planets: ALL, cap: 'All ten planets in Frida\u2019s chart.' },
  { planets: ['MOON'], signs: ['Taurus'], house: 10, cap: 'Frida\u2019s Moon (what) is in Taurus (how) in the 10th house (where).' },
  { planets: ['SUN', 'MARS'], line: ['SUN', 'MARS', 'hard'], cap: 'Frida\u2019s Sun and Mars are 180 degrees apart. That\u2019s an opposition.' },
  { planets: ['MOON'], signs: ['Taurus'], cap: 'Frida\u2019s Moon is in Taurus, the sign where the Moon is exalted.' },
  { planets: ['SUN'], signs: ['Leo', 'Cancer'], house: 11, rising: true, cap: 'Frida has Leo rising, and the Sun rules Leo. Her Sun is in Cancer, in the 11th house.' },
  { planets: ['SUN', 'JUPITER', 'NEPTUNE'], signs: ['Cancer'], cap: 'Frida has three planets in Cancer: the Sun, Jupiter, and Neptune. That\u2019s a stellium.' },
]



const at = (k: StillChart) => (lon: number, r: number): [number, number] => {
  const a = ((180 + lon - k.asc) * Math.PI) / 180
  return [f(180 + r * Math.cos(a)), f(180 - r * Math.sin(a))]
}
const width = (k: StillChart, h: number) => m360(k.cusps[h % 12 + 1] - k.cusps[h])
type Pt = ReturnType<typeof at>
const slice = (pt: Pt, a: number, b: number, R: number, r: number) =>
  `M${pt(a, R).join(' ')}A${R} ${R} 0 0 0 ${pt(b, R).join(' ')}L${pt(b, r).join(' ')}A${r} ${r} 0 0 1 ${pt(a, r).join(' ')}Z`
const glyph = (id: string, [x, y]: [number, number], s: number, color: string, w = 2) =>
  `<svg x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id.toLowerCase()}"></use></svg>`
const houseSlice = (k: StillChart, h: number) => slice(at(k), k.cusps[h], k.cusps[h] + width(k, h), 132, 50)
const signSlice = (k: StillChart, i: number) => slice(at(k), i * 30, i * 30 + 30, 170, 132)
const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const EDGE = 'var(--rule)', DIM = 'var(--sub)', DARK = '#12162E', LILAC = '#9AA8FF'

/** The dim chart, once per page for each person on it. "rcm" is the plain shape the small row pictures use. */
export function chartBase(k: StillChart): string {
  const pt = at(k)
  return `<svg class="rcdefs" width="0" height="0" aria-hidden="true"><symbol id="rcm-${k.id}" viewBox="0 0 360 360">${
    HOUSES.map(h => `<path d="${houseSlice(k, h)}" fill="var(--sky)" stroke="${EDGE}"/>`).join('')}${
    SIGNS.map((_, i) => `<path d="${signSlice(k, i)}" fill="var(--panel2)" stroke="${EDGE}"/>`).join('')}</symbol><symbol id="rcw-${k.id}" viewBox="0 0 360 360"><use href="#rcm-${k.id}" width="360" height="360"/>${
    SIGNS.map((s, i) => glyph(s, pt(i * 30 + 15, 151), 23, DIM)).join('')}${
    Object.keys(k.place).map(id => { const p = pt(...k.place[id]); return `<circle cx="${p[0]}" cy="${p[1]}" r="12" fill="var(--panel2)"/>${glyph(id, p, 15, DIM)}` }).join('')}</symbol></svg>`
}

function lights(k: StillChart, lit: Lit, mini: boolean): string {
  const { planets = [], signs = [], line, rising, angles, houses } = lit, pt = at(k)
  const on = lit.house === undefined ? [] : [lit.house].flat(), faint = signs.length === 12
  let o = `<use href="#${mini ? 'rcm' : 'rcw'}-${k.id}" width="360" height="360"/>`
  if (houses) o += HOUSES.filter(h => !on.includes(h)).map(h => `<path d="${houseSlice(k, h)}" fill="${LILAC}" fill-opacity=".1" stroke="${EDGE}"/>`).join('')
  o += on.map(h => `<path d="${houseSlice(k, h)}" fill="${LILAC}" fill-opacity=".34"/>`).join('')
  for (const s of signs) {
    const i = SIGNS.indexOf(s as typeof SIGNS[number]), c = GROUP_COLOR[ELEMENT_OF[s]]
    o += `<path d="${signSlice(k, i)}" fill="${c}" fill-opacity="${faint ? .3 : .9}" stroke="${EDGE}"/>${mini ? '' : glyph(s, pt(i * 30 + 15, 151), 23, faint ? c : DARK)}`
  }
  if (!mini) o += HOUSES.map(h => { const p = pt(k.cusps[h] + width(k, h) / 2, 62); return `<text x="${p[0]}" y="${f(p[1] + 5)}" text-anchor="middle" font-size="14" fill="${houses || on.includes(h) ? 'var(--fg)' : DIM}">${h}</text>` }).join('')
  if (line) {
    const [a, b] = [line[0], line[1]].map(id => pt(k.place[id][0], 97)), hard = line[2] === 'hard'
    o += `<path d="M${a.join(' ')}L${b.join(' ')}" stroke="${hard ? '#e2685d' : '#5b8def'}" stroke-width="${mini ? 9 : 3.5}"${hard ? ` stroke-dasharray="${mini ? '24 14' : '9 7'}"` : ''}/>`
  }
  for (const id of planets) {
    const p = pt(...k.place[id])
    o += `<circle cx="${p[0]}" cy="${p[1]}" r="${mini ? 19 : 15}" fill="${DISC[id]}" stroke="var(--sky)" stroke-width="2"/>${mini ? '' : glyph(id, p, 20, DARK, 2.2)}`
  }
  const dot = (lon: number, r = 8) => { const p = pt(lon, 170); return `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${DISC.RISING}" stroke="var(--sky)" stroke-width="2"/>` }
  const word = (x: number, y: number, t: string, a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="15" font-weight="700" fill="${DISC.RISING}" stroke="var(--sky)" stroke-width="5" paint-order="stroke">${t}</text>`
  if (rising) o += dot(k.asc, mini ? 20 : 8) + (mini ? '' : word(2, k.riseY, 'Rising'))
  if (angles && k.mc !== undefined) o += dot(k.mc) + word(pt(k.mc, 170)[0], -5, 'Midheaven', 'middle') + dot(k.asc + 180) + word(358, 166, 'Descendant', 'end')
  return o
}

export const miniChart = (k: StillChart, lit: Lit) => `<svg class="rcmini" viewBox="0 0 360 360" aria-hidden="true">${lights(k, lit, true)}</svg>`
export const chartPicture = (k: StillChart, lit: Lit) =>
  `<svg viewBox="${lit.angles ? '0 -20 360 380' : '0 0 360 360'}" role="img" aria-label="${k.who}, with the part to look at lit up">${lights(k, lit, false)}</svg><figcaption>${lit.cap}</figcaption>`

/** The course on /start: one chart, parts of it lit, with bigger house numbers and, if asked, planets or houses that can be tapped. */
export function courseChart(k: StillChart, lit: Partial<Lit>, alt: string, touch?: 'planet' | 'house'): string {
  const pt = at(k), name = (id: string) => id[0] + id.slice(1).toLowerCase()
  const tap = (id: string, label: string, shape: string) => `<g data-part="${id}" role="button" tabindex="0" aria-label="${label}">${shape}</g>`
  const taps = touch === 'planet' ? Object.keys(k.place).map(id => { const p = pt(...k.place[id]); return tap(id, name(id), `<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="transparent"/>`) })
    : touch === 'house' ? HOUSES.map(h => tap(String(h), `House ${h}`, `<path d="${houseSlice(k, h)}" fill="transparent"/>`)) : []
  return `${chartBase(k)}<svg viewBox="0 0 360 360" role="${touch ? 'group' : 'img'}" aria-label="${alt}">${lights(k, { cap: '', ...lit }, false).replaceAll('font-size="14"', 'font-size="19"')}${taps.join('')}</svg>`
}

/** Lesson 18's pictures. */
export const wheel = (step: number, mini = false) => mini ? miniChart(FRIDA, LIT[step]) : `<figure class="rcpic">${chartPicture(FRIDA, LIT[step])}</figure>`
