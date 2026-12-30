import { ECLIPSES } from '@/lib/eclipses'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import { FRIDA, chartBase, chartPicture } from '@/lib/read-chart'

// Lesson 36, "Eclipses" (owner 12/30, version A of three): every New and Full Moon of 2027, from the site's engine (UT dates).
// Which are eclipses comes from NASA's list in lib/eclipses.ts. Check with scripts/check-eclipse-year.ts.
/** Date, full (1) or new (0), degrees the Moon is above the Sun's path (minus is below), heading up (1) or down (-1), the Moon's place in the zodiac. */
const ROWS: [string, number, number, number, number][] = [
  ["01-07", 0, -2.84, 1, 287.3], ["01-22", 1, 1.62, -1, 122.24], ["02-06", 0, -0.26, 1, 317.63], ["02-20", 1, -1.03, -1, 152.09],
  ["03-08", 0, 2.35, 1, 347.58], ["03-22", 1, -3.42, -1, 181.59], ["04-06", 0, 4.36, 1, 16.95], ["04-20", 1, -4.92, -1, 210.62],
  ["05-06", 0, 5.14, 1, 45.71], ["05-20", 1, -4.98, 1, 239.23], ["06-04", 0, 4.42, -1, 73.97], ["06-19", 1, -3.62, 1, 267.56],
  ["07-04", 0, 2.55, -1, 101.96], ["07-18", 1, -1.39, 1, 295.81], ["08-02", 0, 0.14, -1, 129.92], ["08-17", 1, 1.13, 1, 324.2],
  ["08-31", 0, -2.31, -1, 158.1], ["09-15", 1, 3.44, 1, 352.88], ["09-30", 0, -4.3, -1, 186.72], ["10-15", 1, 4.93, 1, 21.98],
  ["10-29", 0, -5.14, -1, 215.9], ["11-14", 1, 4.94, -1, 51.52], ["11-28", 0, -4.38, 1, 245.65], ["12-13", 1, 3.41, -1, 81.41],
  ["12-27", 0, -2.3, 1, 275.84],
]
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export interface Lunation { iso: string; date: string; full: boolean; lat: number; up: number; lon: number; kind: string }
export const YEAR: Lunation[] = ROWS.map(([d, full, lat, up, lon]) => ({
  iso: `2027-${d}`, date: `${MONTHS[Number(d.slice(0, 2)) - 1]} ${Number(d.slice(3))}`, full: full === 1, lat, up, lon, kind: ECLIPSES.find(e => e.date === `2027-${d}`)?.kind ?? '',
}))

// How the top picture is drawn: pixels for each degree above or below, and the discs. They touch only when there is an eclipse (tested).
export const TALL = 22, SUN_R = 15.5, SHADOW_R = 18.5
export const moonR = (m: Lunation) => (/^Total solar/.test(m.kind) ? 17 : /^Annular/.test(m.kind) ? 12.5 : 14.5)
/** A solar eclipse is drawn from the strip of Earth that sees it, so the Moon is centered on the Sun. */
export const drawnLat = (m: Lunation) => (m.kind && !m.full ? 0 : m.lat)

const SAID: Record<string, string> = {
  'Annular solar eclipse': 'The Moon is a little too far away to cover the Sun, so a ring of light stays around it.',
  'Total solar eclipse': 'From a narrow strip of Earth, the Moon covers the whole Sun.',
  'Penumbral lunar eclipse': 'The Moon passes through the faint outer edge of Earth\u2019s shadow and dims a little.',
}
export function said(m: Lunation): string {
  if (m.kind) return SAID[m.kind]
  const where = `${Math.abs(m.lat) < 2 ? 'just ' : ''}${m.lat > 0 ? 'above' : 'below'}`
  return m.full ? `The Moon passes ${where} Earth\u2019s shadow and stays bright.` : `The Moon passes ${where} the Sun, so nothing is blocked.`
}
export const spotOf = (lon: number) => `${Math.floor(lon % 30)}\u00b0 ${SIGN_NAMES[Math.floor(lon / 30)]}`

// Stills, drawn as text so the article needs no script for them.
const SUN = '#F4C04E', MOON = '#EEF0FA', EARTH = '#5FA8F0'
const word = (x: number, y: number, t: string) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="15" fill="#C3CBFF">${t}</text>`
/** What stands in the middle: the Moon at a solar eclipse, Earth at a lunar one. The band is the shadow. */
export function lineUp(lunar: boolean): string {
  const [mid, end] = lunar ? [['Earth', EARTH, 17], ['Moon', '#B8685F', 9]] as const : [['Moon', MOON, 9], ['Earth', EARTH, 17]] as const
  const shade = lunar ? 'M150 33L282 38V62L150 67Z' : 'M150 41L262 48V52L150 59Z'
  return `<svg viewBox="0 20 300 78" role="img" aria-label="In a line: Sun, ${mid[0]}, ${end[0]}"><path d="M34 26L150 ${50 - mid[2]}V${50 + mid[2]}L34 74Z" fill="${SUN}" fill-opacity=".16"/><path d="${shade}" fill="#0F1328"/><circle cx="34" cy="50" r="25" fill="${SUN}"/><circle cx="150" cy="50" r="${mid[2]}" fill="${mid[1]}"/><circle cx="264" cy="50" r="${end[2]}" fill="${end[1]}"/>${lunar ? '' : '<circle cx="248.5" cy="50" r="3" fill="#0F1328"/>'}${word(34, 93, 'Sun')}${word(150, 93, mid[0])}${word(264, 93, end[0])}</svg>`
}
/** The article's worked example: 30 degrees of Aries, with the two house starts and the eclipse on it. */
export function ariesStrip(): string {
  const x = (d: number) => 12 + d * 11.2
  const mark = (d: number, label: string, a: string) => `<path d="M${x(d)} 40V92" stroke="#EEF0FA" stroke-width="2.5"/><text x="${x(d)}" y="112" text-anchor="${a}" font-size="15" fill="#C3CBFF">${label}</text>`
  return `<figure class="ecstrip"><svg viewBox="0 0 360 120" role="img" aria-label="The sign Aries as a bar. The 6th house starts at 3 degrees, the eclipse is at 15, and the 7th house starts at 28."><rect x="12" y="44" width="336" height="44" rx="10" fill="#252C58"/><rect x="${x(3)}" y="44" width="${25 * 11.2}" height="44" fill="#5A68B8"/><text x="${x(8.6)}" y="71" text-anchor="middle" font-size="15" fill="#EEF0FA">6th house</text>${mark(3, 'starts at 3\u00b0', 'start')}${mark(28, '7th house starts at 28\u00b0', 'end')}<circle cx="${x(15)}" cy="66" r="13" fill="#0F1328" stroke="${SUN}" stroke-width="3.5"/><text x="${x(15)}" y="28" text-anchor="middle" font-size="16" fill="${SUN}">Eclipse at 15\u00b0</text></svg><figcaption>All of this bar is Aries. The eclipse is in the 6th house part of it.</figcaption></figure>`
}
const AUG2 = YEAR.find(m => m.iso === '2027-08-02')!
/** August 2, 2027 on Frida Kahlo's chart: both checks from the article in one picture. */
export function fridaEclipse(): string {
  const a = ((180 + AUG2.lon - FRIDA.asc) * Math.PI) / 180, x = Math.round(180 + 170 * Math.cos(a)), y = Math.round(180 - 170 * Math.sin(a))
  const dot = `<circle cx="${x}" cy="${y}" r="10" fill="#0F1328" stroke="${SUN}" stroke-width="4"/><text x="2" y="${y - 20}" font-size="15" font-weight="700" fill="${SUN}" stroke="var(--sky)" stroke-width="5" paint-order="stroke">Eclipse</text>`
  return `${chartBase(FRIDA)}<figure class="rcpic ecfrida">${chartPicture(FRIDA, { house: 12, planets: ['MERCURY'], cap: `<b>Both checks, on Frida Kahlo\u2019s chart</b>The solar eclipse of August 2, 2027 is at ${spotOf(AUG2.lon)}. That\u2019s in her 12th house, and less than 4 degrees from her Mercury.` }).replace('</svg><figcaption>', `${dot}</svg><figcaption>`)}</figure>`
}
/** The degrees to look up, with a way to find the houses. */
export const fiveOf2027 = (coin: (sign: string) => string) => `<h3>The five eclipses of 2027</h3><ul class="dgex eclist">${YEAR.filter(m => m.kind).map(m =>
  `<li>${coin(SIGN_NAMES[Math.floor(m.lon / 30)])}<span><b>${m.date}</b>${m.full ? 'Lunar' : 'Solar'}, ${m.kind.split(' ')[0].toLowerCase()}</span><span>${spotOf(m.lon)}</span></li>`).join('')}</ul>`
