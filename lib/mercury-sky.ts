import { SIGN_NAMES } from '@/lib/redesign/astro'

// Mercury and the Earth around the Sun, for the picture in lesson 38. The orbits are JPL's mean elements (Standish),
// turned to the zodiac of date; the turning points come from the site's own engine. The test checks one against the other.
export const DAY = 86400000
const RAD = Math.PI / 180
export const mod = (x: number, n = 360) => ((x % n) + n) % n
/** How far `to` is past `from`, the short way: -180 to 180. */
export const past = (to: number, from: number) => mod(to - from + 180) - 180

// a, e, inclination, mean longitude, perihelion, node: at J2000, then the change per century.
const MERCURY = [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]]
export const EARTH = [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]]
type XY = [number, number]
export function around(el: number[][], ms: number): XY {
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525
  const [a, e, I, L, w, O] = el[0].map((x, i) => x + el[1][i] * T)
  const M = mod(L - w) * RAD
  let E = M
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E)
  const o = (w - O) * RAD, N = (O + 1.396971 * T) * RAD, c = Math.cos(I * RAD)
  return [
    (Math.cos(o) * Math.cos(N) - Math.sin(o) * Math.sin(N) * c) * x + (-Math.sin(o) * Math.cos(N) - Math.cos(o) * Math.sin(N) * c) * y,
    (Math.cos(o) * Math.sin(N) + Math.sin(o) * Math.cos(N) * c) * x + (-Math.sin(o) * Math.sin(N) + Math.cos(o) * Math.cos(N) * c) * y,
  ]
}
/** A direction (degrees of the zodiac) and a distance (Earth to Sun = 1), seen from the Earth. */
export interface Seen { lon: number; far: number }
const seen = (x: number, y: number): Seen => ({ lon: mod(Math.atan2(y, x) / RAD), far: Math.hypot(x, y) })
export const sunAt = (ms: number): Seen => { const e = around(EARTH, ms); return seen(-e[0], -e[1]) }
/** Mercury from the Earth at `ms`. With `on`, where it is in its orbit on another day, the Earth held still. */
export function mercuryAt(ms: number, on = ms): Seen { const e = around(EARTH, ms), m = around(MERCURY, on); return seen(m[0] - e[0], m[1] - e[1]) }

export interface Retro { from: number; to: number; start: number; end: number }   // start and end: degrees of the zodiac
const r = (from: string, start: number, to: string, end: number): Retro => ({ from: Date.parse(`${from}Z`), start, to: Date.parse(`${to}Z`), end })
export const RETROS: Retro[] = [
  r('2026-10-24T07:13', 230.98, '2026-11-13T15:54', 215.03),
  r('2027-02-09T17:37', 335.98, '2027-03-03T12:33', 320.92),
  r('2027-06-10T18:16', 96.36, '2027-07-04T19:40', 87.47),
  r('2027-10-07T14:38', 214.93, '2027-10-28T14:11', 199.31),
  r('2028-01-24T11:03', 319.7, '2028-02-14T12:38', 303.99),
  r('2028-05-21T08:44', 76.31, '2028-06-14T06:07', 67.76),
  r('2028-09-19T16:34', 198.59, '2028-10-11T10:28', 183.48),
  r('2029-01-07T07:57', 303.63, '2029-01-27T18:41', 287.54),
  r('2029-05-01T23:06', 56.67, '2029-05-25T19:21', 47.56),
  r('2029-09-02T12:19', 181.83, '2029-09-25T02:02', 167.45),
  r('2029-12-22T05:51', 287.71, '2030-01-11T05:46', 271.44),
]
export const FIRST = RETROS[1]
export const isRetro = (ms: number) => RETROS.some(x => ms >= x.from && ms < x.to)
export const nextRetro = (ms: number) => RETROS.find(x => x.from > ms)
const middle = (x: Retro) => mod(x.start + past(x.end, x.start) / 2)

// Which way the picture faces. It holds still around each retrograde, so that the backward slide shows, and turns to the next one in between.
const HOLD = 17 * DAY
export function facing(ms: number): number {
  let i = RETROS.findIndex(x => ms < x.to + HOLD)
  if (i < 0) i = RETROS.length - 1
  const b = RETROS[i], a = RETROS[i - 1]
  if (!a || ms >= b.from - HOLD) return middle(b)
  const u = (ms - a.to - HOLD) / (b.from - a.to - 2 * HOLD), s = u * u * (3 - 2 * u)
  return mod(middle(a) + mod(middle(b) - middle(a)) * s)
}

export const signOf = (lon: number) => Math.floor(mod(lon) / 30)
export const place = (lon: number) => `${Math.floor(mod(lon) % 30)}\u00b0 ${SIGN_NAMES[signOf(lon)]}`
const fmt = (o: Intl.DateTimeFormatOptions) => { const d = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...o }); return (ms: number) => d.format(ms) }
export const longDay = fmt({ month: 'long', day: 'numeric' })
export const shortDay = fmt({ month: 'short', day: 'numeric' })
export const monthYear = fmt({ month: 'short', year: 'numeric' })

/** Twelve months from the start of this month (Eastern), kept inside the list above. */
export function yearFrom(now: number): [number, number] {
  const [y, m] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit' }).format(now).split('-').map(Number)
  const start = Math.max(Date.UTC(2026, 11, 1, 5), Math.min(Date.UTC(2028, 11, 1, 5), Date.UTC(y, m - 1, 1, 5)))
  const d = new Date(start)
  return [start, Date.UTC(d.getUTCFullYear() + 1, d.getUTCMonth(), 1, 5)]
}

/** The shadow periods: when Mercury first reaches the degree it will back up to, and when it's past the one it turned at. */
export function shadows(x: Retro): [number, number] {
  let a = x.from, b = x.to
  while (past(mercuryAt(a).lon, x.end) > 0) a -= DAY / 4
  while (past(mercuryAt(b).lon, x.start) < 0) b += DAY / 4
  return [a, b]
}

// The still picture beside the shadow periods: time runs down, the zodiac runs across, and the path folds over the same stretch.
export function foldedPath(x: Retro = FIRST): string {
  const [pre, post] = shadows(x), c = middle(x), n = (v: number) => Math.round(v * 10) / 10
  const X = (lon: number) => 180 + past(lon, c) * 9.4, Y = (ms: number) => 58 + (ms - pre) / (post - pre) * 210
  const line = (a: number, b: number, look: string) => {
    const p: string[] = []
    for (let i = 0; i <= 40; i++) { const t = a + (b - a) * i / 40; p.push(`${n(X(mercuryAt(t).lon))} ${n(Y(t))}`) }
    return `<path d="M${p.join('L')}" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" ${look}/>`
  }
  const text = (px: number, y: number, t: string, end = false, k = '#E6E9F5', w = 400) => `<text x="${n(px)}" y="${n(y)}" text-anchor="${end ? 'end' : 'start'}" fill="${k}" font-size="15" font-weight="${w}">${t}</text>`
  const l = X(x.end), rt = X(x.start), edge = X(Math.ceil(c / 30 - 0.5) * 30), G = '#9EE2B5', H = '#C3CBFF'
  const words = `Mercury\u2019s path from ${longDay(pre)} to ${longDay(post)}, ${new Date(x.from).getUTCFullYear()}: forward to ${place(x.start)}, back to ${place(x.end)}, then forward over the same stretch`
  return `<figure class="rcpic mrfold"><svg viewBox="0 0 360 292" role="img" aria-label="${words}" font-family="inherit"><rect width="360" height="292" rx="16" fill="#171C3A"/><rect x="${n(l)}" width="${n(rt - l)}" height="292" fill="${H}" opacity=".12"/>`
    + `<path d="M${n(edge)} 0V292" stroke="#2E3663" stroke-width="1.5"/>${text(edge - 10, 26, SIGN_NAMES[signOf(x.end)], true, H, 700)}${text(edge + 10, 26, SIGN_NAMES[signOf(x.start)], false, H, 700)}`
    + line(pre, x.from, `stroke="${G}"`) + line(x.from, x.to, `stroke="${H}" stroke-dasharray="1 9"`) + line(x.to, post, `stroke="${G}"`)
    + text(l - 12, Y(pre) + 5, shortDay(pre), true) + text(rt + 12, Y(x.from) + 5, shortDay(x.from)) + text(l - 12, Y(x.to) + 5, shortDay(x.to), true) + text(rt + 12, Y(post) + 5, shortDay(post))
    + `</svg><figcaption>${new Date(x.from).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}, read from the top down. Mercury crosses the pale stretch three times: forward (preshadow), back (dotted), and forward again (postshadow).</figcaption></figure>`
}
