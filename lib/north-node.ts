import { SIGN_NAMES } from '@/lib/redesign/astro'
import { FRIDA, chartBase, chartPicture } from '@/lib/read-chart'

// Lesson 26, "The North Node" (owner 12/30, version B of three): every time the North Node changes sign, 1900 to 2035 (UT), and the sign
// it enters. From the site's engine: the true node, as on chart pages. Check with scripts/check-north-node.ts.
export const CHANGES: [string, number][] = [
  ['1900-01-01', 8], ['1901-01-20T22:36', 7], ['1902-07-21T06:24', 6], ['1904-01-15T11:46', 5], ['1905-09-18T04:01', 4], ['1907-03-30T05:47', 3],
  ['1908-09-27T04:42', 2], ['1910-03-23T16:39', 1], ['1911-12-08T09:27', 0], ['1913-06-06T04:08', 11], ['1914-12-03T11:54', 10], ['1916-05-31T18:49', 9],
  ['1918-02-13T19:01', 8], ['1919-08-15T09:04', 7], ['1921-02-07T13:07', 6], ['1922-08-23T01:05', 5], ['1922-08-27T21:46', 6], ['1922-08-31T09:53', 5],
  ['1924-04-23T02:18', 4], ['1925-10-26T16:49', 3], ['1927-04-16T20:07', 2], ['1928-12-28T11:37', 1], ['1930-07-07T16:43', 0], ['1931-12-28T05:09', 11],
  ['1933-06-24T15:21', 10], ['1935-03-08T18:10', 9], ['1936-09-14T05:06', 8], ['1938-03-03T22:38', 7], ['1939-09-11T23:24', 6], ['1941-05-24T08:33', 5],
  ['1942-11-21T05:03', 4], ['1944-05-11T15:49', 3], ['1945-12-02T20:22', 2], ['1946-01-01T14:00', 3], ['1946-01-03T10:10', 2], ['1947-08-02T10:11', 1],
  ['1949-01-25T23:53', 0], ['1950-07-26T21:38', 11], ['1952-03-28T09:55', 10], ['1953-10-09T03:55', 9], ['1955-04-02T22:16', 8], ['1956-10-04T08:05', 7],
  ['1958-06-16T10:56', 6], ['1959-12-15T17:29', 5], ['1961-06-10T20:03', 4], ['1962-12-23T04:04', 3], ['1964-08-25T10:46', 2], ['1966-02-19T16:57', 1],
  ['1967-08-19T18:04', 0], ['1969-04-19T05:16', 11], ['1970-11-02T07:28', 10], ['1972-04-27T07:42', 9], ['1973-10-27T01:35', 8], ['1975-07-10T00:11', 7],
  ['1977-01-07T18:09', 6], ['1978-07-05T10:46', 5], ['1980-01-05T17:45', 4], ['1980-01-06T23:23', 5], ['1980-01-12T20:17', 4], ['1981-09-20T17:50', 3],
  ['1981-09-21T01:39', 4], ['1981-09-24T08:14', 3], ['1983-03-16T03:28', 2], ['1984-09-11T17:17', 1], ['1986-04-06T05:24', 0], ['1986-05-05T19:07', 1],
  ['1986-05-08T19:32', 0], ['1987-12-02T05:32', 11], ['1989-05-22T11:43', 10], ['1990-11-18T18:16', 9], ['1992-08-01T21:06', 8], ['1994-02-01T08:18', 7],
  ['1995-07-31T11:48', 6], ['1997-01-25T01:39', 5], ['1998-10-20T05:55', 4], ['2000-04-09T02:03', 3], ['2001-10-13T02:08', 2], ['2003-04-14T00:45', 1],
  ['2004-12-26T07:14', 0], ['2006-06-22T09:36', 11], ['2007-12-15T00:28', 10], ['2007-12-16T04:29', 11], ['2007-12-18T10:28', 10], ['2009-08-21T16:50', 9],
  ['2011-03-03T11:59', 8], ['2012-08-30T03:20', 7], ['2014-02-18T14:05', 6], ['2015-11-12T01:09', 5], ['2017-05-09T18:22', 4], ['2018-11-06T17:54', 3],
  ['2020-05-05T05:18', 2], ['2022-01-18T19:11', 1], ['2023-07-17T20:11', 0], ['2025-01-11T23:28', 11], ['2026-07-27T00:47', 10], ['2028-03-26T15:46', 9],
  ['2029-09-23T12:14', 8], ['2031-03-21T00:04', 7], ['2032-12-02T05:12', 6], ['2034-06-03T17:31', 5], ['2035-11-30T07:34', 4],
]
const mod = (x: number, n = 360) => ((x % n) + n) % n
const f = (n: number) => Math.round(n * 10) / 10
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const FIRST = 1900, LAST = 2030, START = 1990 * 12 + 6
const TIMES = CHANGES.map(([d, s]) => ({ t: Date.parse(d.length > 10 ? `${d}Z` : d), sign: s }))
export const signAt = (t: number) => TIMES.reduce((s, c) => (c.t <= t ? c.sign : s), TIMES[0].sign)

// Around a sign change the node can step back and forth for a few days. Only the last crossing counts for where the ring is drawn.
const LINES = TIMES.filter((c, i) => i > 0 && (i === TIMES.length - 1 || TIMES[i + 1].t - c.t > 1e10)).map((c, i) => ({ t: c.t, lon: 240 - i * 30, sign: c.sign }))
/** Where the ring is drawn: evened out between sign changes, and counted down past 0 so it always turns backward. */
export function drawnAt(t: number): number {
  if (t < LINES[0].t) return 240 + ((LINES[0].t - t) / 864e5) * 0.0529
  const i = Math.max(0, LINES.findIndex((c, n) => n === LINES.length - 2 || LINES[n + 1].t > t))
  return LINES[i].lon - (30 * (t - LINES[i].t)) / (LINES[i + 1].t - LINES[i].t)
}
const long = (t: number) => { const d = new Date(t); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}` }

export interface NodeMonth { lon: number; north: number[]; south: number[]; note: string; from: string; to: string }
/** What a birth month gives (month counted from year 0). Two signs when the node changed during it. */
export function nodeMonth(m: number): NodeMonth {
  const a = Date.UTC(Math.floor(m / 12), m % 12, 1), z = Date.UTC(Math.floor(m / 12), m % 12 + 1, 1)
  const hits = TIMES.filter((c, i) => i > 0 && c.t >= a && c.t < z), north = [...new Set([signAt(a), ...hits.map(c => c.sign)])]
  const day = (t: number) => `${MONTHS[m % 12]} ${new Date(t).getUTCDate()}`
  const note = !hits.length ? '' : hits.length === 1
    ? `Born before ${day(hits[0].t)}, your North Node is in ${SIGN_NAMES[north[0]]}. Born after it, ${SIGN_NAMES[hits[0].sign]}. On the day itself, your chart will tell you.`
    : `They went back and forth between ${day(hits[0].t)} and ${day(hits[hits.length - 1].t)}. Your chart will tell you which side you\u2019re on.`
  const mid = (a + z) / 2, i = LINES.reduce((n, c, k) => (c.t <= mid ? k : n), -1)
  return { lon: drawnAt(mid), north, south: north.map(s => (s + 6) % 12), note, from: i < 0 ? '' : long(LINES[i].t), to: long(LINES[i + 1].t) }
}
/** The month in the middle of the nearest stay in a sign. */
export function monthIn(sign: number, near: number): number {
  const stays = LINES.slice(0, -1).map((c, i) => ({ sign: c.sign, t: (c.t + LINES[i + 1].t) / 2 })).filter(s => s.sign === sign)
    .map(s => { const d = new Date(s.t); return d.getUTCFullYear() * 12 + d.getUTCMonth() }).filter(m => m < (LAST + 1) * 12)
  return stays.reduce((best, m) => (Math.abs(m - near) < Math.abs(best - near) ? m : best))
}

/** The month in the middle of the next sign the nodes back into, or null past the last year. */
export function nextStay(m: number): number | null {
  const end = Date.UTC(Math.floor(m / 12), m % 12 + 1, 1), i = LINES.findIndex(c => c.t >= end)
  if (i < 0 || i === LINES.length - 1) return null
  const d = new Date((LINES[i].t + LINES[i + 1].t) / 2), to = d.getUTCFullYear() * 12 + d.getUTCMonth()
  return to < (LAST + 1) * 12 ? to : null
}

/** The article's own line for each North Node sign (tested against the article). */
export const TOWARD = ['From accommodating others toward acting on your own judgment.', 'From crisis and intensity toward steadiness and simple pleasures.',
  'From big certainties toward curiosity, questions, and local detail.', 'From status and control toward feeling, family, and care.', 'From blending into the group toward personal expression.',
  'From drifting toward practical routines and useful skill.', 'From going it alone toward partnership and fairness.', 'From holding on to comfort toward depth and change.',
  'From gathering facts toward meaning and belief.', 'From staying in the familiar nest toward responsibility in the wider world.', 'From needing the spotlight toward group aims and shared ideas.',
  'From control and analysis toward trust and compassion.']

// Stills, drawn as text so the article needs no script for them. The South Node is the same symbol upside down.
export const NORTH = '#9EE2B5', SOUTH = '#C3CBFF'
const GOLD = '#F4C04E'
const node = (x: number, y: number, r: number, south = false) => {
  const s = f(r * 1.35)
  return `<g transform="translate(${f(x)} ${f(y)})${south ? ' rotate(180)' : ''}"><circle r="${r}" fill="${south ? SOUTH : NORTH}" stroke="#141935" stroke-width="2"/><svg x="${f(-s / 2)}" y="${f(-s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#north-node"></use></svg></g>`
}
/** The Moon's tilted path from outside: the half north of the Sun's path in front of the disc, the south half behind it. */
export function crossings(): string {
  const rad = (a: number) => (a * Math.PI) / 180, V = rad(28), N = 18
  const P = (l: number, r: number, z = 0) => [180 + Math.cos(rad(l)) * r, 126 - Math.sin(rad(l)) * r * Math.sin(V) - z * Math.cos(V)]
  const M = (l: number) => P(l, 124, Math.sin(rad(l - N)) * 124 * Math.tan(rad(21)))
  const line = (at: (l: number) => number[], a: number, b: number) => Array.from({ length: (b - a) / 6 + 1 }, (_, i) => at(a + i * 6).map(f).join(' ')).join('L')
  const n = M(N), s = M(N + 180), text = (x: number, y: number, a: string, c: string, t: string) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" font-size="16" fill="${c}">${t}</text>`
  const arrow = (l: number) => { const [x, y] = M(l), [x2, y2] = M(l + 2); return `<path d="M-6 -7L4 0L-6 7" transform="translate(${f(x)} ${f(y)}) rotate(${f(Math.atan2(y2 - y, x2 - x) * 180 / Math.PI)})" fill="none" stroke="#EEF0FA" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` }
  return `<figure class="ecstrip"><svg viewBox="0 0 360 252" role="img" aria-label="The Moon\u2019s tilted path crosses the Sun\u2019s path at two points, the North Node and the South Node, on opposite sides of Earth"><path d="M${line(M, N + 180, N + 360)}" fill="none" stroke="#8791CF" stroke-width="3.5"/>${arrow(290)}<path d="M${line(l => P(l, 160), 0, 360)}Z" fill="#252C58" fill-opacity=".6" stroke="${GOLD}" stroke-width="2.5" stroke-dasharray="1 7" stroke-linecap="round"/><path d="M${n.map(f).join(' ')}L${s.map(f).join(' ')}" stroke="#7F89C4" stroke-width="2"/><circle cx="180" cy="126" r="14" fill="#5FA8F0"/><path d="M${line(M, N, N + 180)}" fill="none" stroke="#EEF0FA" stroke-width="3.5"/>${arrow(95)}${node(n[0], n[1], 15)}${node(s[0], s[1], 15, true)}${text(180, 158, 'middle', '#E6E9F5', 'Earth')}${text(n[0] - 26, n[1] + 24, 'end', NORTH, 'North')}${text(n[0] - 26, n[1] + 42, 'end', NORTH, 'Node')}${text(s[0] + 24, s[1] - 38, 'start', SOUTH, 'South')}${text(s[0] + 24, s[1] - 20, 'start', SOUTH, 'Node')}${text(180, 244, 'middle', GOLD, 'Sun\u2019s path')}</svg><figcaption>The solid line is the Moon\u2019s path. The tilt is drawn bigger than it is.</figcaption></figure>`
}
/** Mean and true node: one keeps a steady pace, the other wobbles around it and now and then turns back. */
export function twoPaces(): string {
  const pts = (w: number) => Array.from({ length: 61 }, (_, i) => `${f(14 + i * 2.2)} ${f(14 + i * 0.95 + w * Math.sin(i * 2 * Math.PI / 20))}`).join('L')
  const pic = (w: number, c: string) => `<svg viewBox="0 0 160 84" aria-hidden="true">${w ? `<path d="M${pts(0)}" fill="none" stroke="#59639F" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>` : ''}<path d="M${pts(w)}" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  return `<div class="fatwo orpair"><div class="dstiles"><div class="dstile">${pic(0, SOUTH)}<b>Mean node</b><small>A steady pace</small></div><div class="dstile">${pic(4.2, NORTH)}<b>True node</b><small>Wobbles, and at times turns back. Our charts use this one.</small></div></div></div>`
}
/** The article's eight ages, in order: swapped, then back. */
export function nodeAges(): string {
  const swapped = ['9', '28', '46 to 47', '65'], back = ['18 to 19', '37', '56', '74']
  const line = (name: string, ages: string[], c: string, what: string) => `<li><span><b style="color:${c}">${name}</b>${what}</span><span>${ages.map(a => `<i>${a}</i>`).join('')}</span></li>`
  return `<ul class="nnages">${line('Return ages', back, GOLD, 'Both nodes are back where they were at birth')}${line('Reversal ages', swapped, SOUTH, 'The two nodes have traded places')}</ul>`
}
/** Frida Kahlo's North Node, from the engine (8:30 a.m. local time). */
export const FRIDA_NODE = 113.41
export function fridaNodes(): string {
  const at = (lon: number, r: number) => { const a = ((180 + lon - FRIDA.asc) * Math.PI) / 180; return [180 + r * Math.cos(a), 180 - r * Math.sin(a)] }
  // Mars is 10 degrees from the South Node and Uranus 13, so they stand clear of it here.
  const k = { ...FRIDA, id: 'fkn', place: { ...FRIDA.place, MARS: [283, 108] as [number, number], URANUS: [273.5, 84] as [number, number] } }
  const [n, s] = [at(FRIDA_NODE, 132), at(FRIDA_NODE + 180, 132)]
  return `${chartBase(k)}<figure class="rcpic ecfrida">${chartPicture(k, { house: 11, signs: ['Cancer'], planets: ['JUPITER'], cap: '<b>Frida Kahlo\u2019s nodes</b>Her North Node is in Cancer, in the 11th house, about 3 degrees from her Jupiter. Her South Node is straight across, in Capricorn, in the 5th.' })
    .replace('</svg><figcaption>', () => `${node(n[0], n[1], 12)}${node(s[0], s[1], 12, true)}</svg><figcaption>`)}</figure>`
}
