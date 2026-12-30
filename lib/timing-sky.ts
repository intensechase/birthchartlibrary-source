import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { FRIDA } from '@/lib/read-chart'
import { MOVED_BY_30, NEAR, NEW_YORK_24, PROGRESSED, RETURNS, SKY } from '@/lib/timing-tables'

// Lessons 37 (transits), 42 (progressions), and 44 (solar returns): what the moving pictures look up, and the still pictures, drawn as text.
export const f = (n: number) => Math.round(n * 10) / 10
export const mod = (x: number, n = 360) => ((x % n) + n) % n
export const near = (a: number, b: number) => mod(a - b + 180) - 180
export const DARK = '#12162E', GRAY = '#A3AACB', LAVENDER = '#C3CBFF', DAY = 864e5
type Pt = (lon: number, r: number) => [number, number]
/** Places around a 360 by 360 circle, with one spot of the zodiac at the top or (for houses) the rising degree at the left. */
export const around = (home: number, turn = 90): Pt => (lon, r) => { const a = (turn + lon - home) * Math.PI / 180; return [f(180 + r * Math.cos(a)), f(180 - r * Math.sin(a))] }
export const slice = (pt: Pt, a: number, b: number, r: number, R: number) =>
  `M${pt(a, R).join(' ')}A${R} ${R} 0 0 0 ${pt(b, R).join(' ')}L${pt(b, r).join(' ')}A${r} ${r} 0 0 1 ${pt(a, r).join(' ')}Z`
export const nameOf = (p: string) => p.charAt(0) + p.slice(1).toLowerCase()
export const theName = (p: string) => (p === 'SUN' || p === 'MOON' ? `the ${nameOf(p)}` : nameOf(p))
const icon = (id: string, x: number, y: number, s: number, color: string) =>
  `<svg x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id.toLowerCase()}"></use></svg>`
const coin = (p: string, x: number, y: number, r: number) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${DISC[p]}"/>${icon(p, x, y, r * 1.35, DARK)}`
const hcoin = (p: string) => `<span class="hcoin" style="background:${DISC[p]}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="${DARK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${p.toLowerCase()}"></use></svg></span>`

// 37. Frida Kahlo's Venus, from July 1, 1943 to July 1, 1944.
export const HER_VENUS = 84.34, YEAR = 366
export const HER_PLANETS = Object.entries(FRIDA.place).filter(([p]) => p !== 'VENUS')
export const placeOn = (p: string, day: number) => { const a = SKY[p], x = day / 3, i = Math.min(a.length - 2, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i) }
export const dateOf = (day: number) => new Date(Date.UTC(1943, 6, 1) + Math.floor(day + 0.01) * DAY).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' })
export const STAYS: Record<string, string> = { MOON: '8 hours at a time', SUN: '4 days', MARS: '8 days', SATURN: '5 months in all' }
const part = (v: number) => `${f(v / YEAR * 100)}%`
/** How long each planet stays within 2 degrees of one spot. */
export const stays = () => `<figure class="tmfig"><figcaption>How long each planet stayed within 2 degrees of Frida Kahlo\u2019s Venus, July 1943 to June 1944</figcaption><ul class="tmrows">${Object.keys(STAYS).map(p =>
  `<li>${hcoin(p)}<div><p><b>${nameOf(p)}</b><span>${STAYS[p]}</span></p><div class="tmbar" style="--k:${DISC[p]}">${NEAR[p].spans.map(([a, b]) => `<i style="left:${part(a)};width:${part(b - a)}"></i>`).join('')}</div></div></li>`).join('')}</ul></figure>`
/** Saturn's three passes as one line that crosses, turns back, and crosses again. */
export function threePasses(): string {
  const x = (d: number) => 14 + d / YEAR * 332, y = (l: number) => 104 - (l - HER_VENUS) * 7.4, hits = NEAR.SATURN.hits
  const line = SKY.SATURN.map((l, i) => `${f(x(i * 3))} ${f(y(l))}`).filter((_, i) => i * 3 <= 352).join('L')
  const labels = [['First', 'August 19'], ['Backing up', 'December 1'], ['Last', 'May 5']]
  return `<figure class="tmfig"><figcaption>Saturn over Frida Kahlo\u2019s Venus, 1943 and 1944</figcaption><svg viewBox="0 0 360 178" role="img" aria-label="Saturn crosses her Venus on August 19, turns back across it on December 1, and crosses it again on May 5"><path d="M4 104H356" stroke="${DISC.VENUS}" stroke-width="3"/><text x="4" y="168" font-size="14" fill="${DISC.VENUS}">Pink line: her Venus</text><path d="M${line}" fill="none" stroke="${DISC.SATURN}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>${hits.map((h, i) => {
    const X = x(h), tx = X + [-26, 18, 6][i], ty = [44, 68, 136][i]
    return `${coin('SATURN', X, 104, 13)}<text x="${f(tx)}" y="${ty}" font-size="15" font-weight="700" fill="var(--fg)">${labels[i][0]}</text><text x="${f(tx)}" y="${ty + 16}" font-size="14" fill="var(--sub)">${labels[i][1]}</text>`
  }).join('')}</svg></figure>`
}

// 42. Born March 10, 1990, at noon in New York (the article gives the date only).
export const MOVERS = ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS'], OLDEST = 80
export const atAge = (p: string, age: number) => { const a = PROGRESSED[p], i = Math.min(a.length - 2, Math.floor(age)); return a[i] + (a[i + 1] - a[i]) * (age - i) }
export const dayFor = (age: number) => new Date(Date.UTC(1990, 2, 10 + age)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' })
export function movedText(p: string, age: number): string {
  if (!age) return 'This person was born March 10, 1990, at noon in New York. The dashed ring marks where the count starts.'
  const g = Math.round(atAge(p, age) - atAge(p, 0)), laps = Math.floor(g / 360), deg = (n: number) => `${n} degree${n === 1 ? '' : 's'}`
  if (laps || p === 'MOON') return laps ? `It has gone around ${['', 'once', 'twice'][laps]}${g % 360 ? ` and ${deg(g % 360)} more` : ''}.` : `It has moved ${deg(g)} from where it started.`
  const a = PROGRESSED[p], sign = (n: number) => Math.floor(a[n] / 30), far = `${deg(g)} from where it started.`
  // Backward on this day: say so, or the slide back looks like a mistake.
  if (a[age] < a[age - 1]) { let t = age; while (a[t - 1] > a[t]) t--; return `It turned retrograde at about ${t}, so it\u2019s moving backward. It\u2019s ${far}` }
  if (sign(age) === sign(0)) return `It\u2019s still in the sign it started in, ${far}`
  let t = age; while (sign(t - 1) === sign(age)) t--
  return `It left ${SIGN_NAMES[mod(sign(t - 1), 12)]} at about ${Math.max(1, Math.round(t - 1 + (sign(t) * 30 - a[t - 1]) / (a[t] - a[t - 1])))}. It\u2019s ${far}`
}
/** How far each planet gets in thirty days, so by 30. */
export const howFar = () => `<figure class="tmfig"><figcaption>How far each planet has moved by age 30, for someone born March 10, 1990, at noon in New York</figcaption><ul class="tmrows">${['MOON', ...MOVERS.filter(p => p !== 'MOON'), 'JUPITER', 'SATURN'].map(p => {
  const g = MOVED_BY_30[p], r = Math.round(g)
  return `<li>${hcoin(p)}<div><p><b>${nameOf(p)}</b><span>${g > 360 ? `once around, plus ${r - 360} degrees` : `${r} degrees`}</span></p><div class="tmbar" style="--k:${DISC[p]}"><i style="left:0;width:${f(Math.min(100, g / 60 * 100))}%"></i></div></div></li>`
}).join('')}</ul></figure>`
/** The article's two Aries Suns, one early in the sign and one late. */
export function sunSigns(): string {
  const lane = (deg: number, y: number) => {
    const t = [0, 30 - deg, 60 - deg, 90 - deg].map(v => Math.min(90, v / 0.986)), x = (a: number) => 2 + a / 90 * 356
    return `<text x="2" y="${y}" font-size="15" fill="var(--ink)">Sun at ${deg} degrees Aries</text>${[0, 1, 2].map(i => {
      const w = x(t[i + 1]) - x(t[i]) - 3, c = GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[i]]]
      return `<rect x="${f(x(t[i]))}" y="${y + 10}" width="${f(w)}" height="44" rx="10" fill="${c}" fill-opacity=".2" stroke="${c}" stroke-opacity=".55"/>${w > 26 ? icon(SIGN_NAMES[i], x(t[i]) + w / 2, y + 32, 24, c) : ''}${i ? `<text x="${f(Math.max(10, x(t[i])))}" y="${y + 72}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--fg)">${Math.round(t[i])}</text>` : ''}`
    }).join('')}`
  }
  return `<figure class="tmfig"><figcaption>The age when the progressed Sun moves on, from Aries to Taurus to Gemini</figcaption><svg viewBox="0 0 360 190" role="img" aria-label="A Sun at 2 degrees Aries reaches Taurus at about 28. A Sun at 25 degrees gets there at about 5.">${lane(2, 14)}${lane(25, 112)}</svg></figure>`
}

// 44. Frida Kahlo's returns.
export const HER_SUN = 103.38, LAST_RETURN = 47
/** All twelve house starts (1 to 12) from the first six. */
export const starts = (six: number[]) => [0, ...six, ...six.map(v => mod(v + 180))]
export const wide = (cu: number[], h: number) => mod(cu[h % 12 + 1] - cu[h])
/** Between two returns the houses turn forward. */
export function startsAt(v: number): number[] {
  const i = Math.min(LAST_RETURN - 1, Math.floor(v)), a = starts(RETURNS[i][2]), b = starts(RETURNS[i + 1][2]), k = v - i
  return k === 0 ? a : k === 1 ? b : a.map((x, h) => mod(x + mod(b[h] - x) * k))
}
export const GOLD = DISC.SUN
export const HOUSE_LINES = ['', 'you, and how you start things', 'your own money', 'talk, learning, and siblings', 'home and family', 'fun, romance, and making things', 'daily work and health', 'partnership', 'shared money and endings', 'travel and belief', 'work and public life', 'friends and groups', 'rest and time alone']
const hour = (day: number, time: string) => { const m = time.match(/(\d+):(\d+) (\w)/)!; return (day - 5) * 24 + (+m[1] % 12) + (m[3] === 'p' ? 12 : 0) + +m[2] / 60 }
/** Eight returns on a two-day strip: later each year, back in a leap year. */
export function returnTimes(): string {
  const x = (h: number) => 82 + h / 48 * 274, spots = RETURNS.slice(1, 9).map(([d, t], i) => ({ year: 1908 + i, t, X: x(hour(d, t)), y: 46 + i * 36, leap: (1908 + i) % 4 === 0 }))
  return `<figure class="tmfig"><figcaption>When the Sun came back for Frida Kahlo, born July 6, 1907. Dashed: a leap year pulls it back.</figcaption><svg viewBox="0 0 360 320" role="img" aria-label="Eight return times from 1908 to 1915, about six hours later each year"><rect x="82" y="24" width="135" height="292" rx="12" fill="var(--panel)"/><rect x="221" y="24" width="135" height="292" rx="12" fill="var(--panel2)"/><text x="149" y="15" text-anchor="middle" font-size="15" fill="var(--fg)">July 5</text><text x="288" y="15" text-anchor="middle" font-size="15" fill="var(--fg)">July 6</text>${
    spots.slice(1).map((s, i) => `<path d="M${f(spots[i].X)} ${spots[i].y}L${f(s.X)} ${s.y}" stroke="${s.leap ? LAVENDER : GOLD}" stroke-width="2.5" opacity=".6"${s.leap ? ' stroke-dasharray="6 5"' : ''}/>`).join('')}${
    spots.map(s => `<text x="0" y="${s.y + 5}" font-size="15" fill="${s.leap ? LAVENDER : 'var(--sub)'}">${s.year}${s.leap ? ' leap' : ''}</text>${coin('SUN', s.X, s.y, 10)}<text x="${f(s.X + (s.X > 268 ? -15 : 15))}" y="${s.y + 5}" text-anchor="${s.X > 268 ? 'end' : 'start'}" font-size="14" fill="var(--fg)" stroke="${s.X > 219 ? 'var(--panel2)' : 'var(--panel)'}" stroke-width="4" paint-order="stroke">${s.t}</text>`).join('')}</svg></figure>`
}
/** A plain house wheel with the Sun's house lit, as text. */
export function houseWheel(cu: number[], lit: number, big = 1): string {
  const pt = around(cu[1], 180), sun = pt(HER_SUN, 108)
  return `<path d="M40 180A140 140 0 0 1 320 180Z" fill="#252C58"/><path d="M40 180A140 140 0 0 0 320 180Z" fill="#141935"/><path d="${slice(pt, cu[lit], cu[lit] + wide(cu, lit), 46, 140)}" fill="#54451F" stroke="${GOLD}" stroke-width="2"/>${
    Array.from({ length: 12 }, (_, i) => i + 1).map(h => { const m = pt(cu[h] + wide(cu, h) / 2, big > 1 ? 74 : 64); return `<path d="M${pt(cu[h], 46).join(' ')}L${pt(cu[h], 140).join(' ')}" stroke="#4A5490" stroke-width="1.5"/>${big > 1 && h !== lit ? '' : `<text x="${m[0]}" y="${f(m[1] + 5 * big)}" text-anchor="middle" font-size="${h === lit ? 18 * big : 14}" font-weight="${h === lit ? 700 : 400}" fill="${h === lit ? GOLD : '#C3CBFF'}">${h}</text>`}` }).join('')}<circle cx="180" cy="180" r="46" fill="var(--sky)" stroke="#4A5490"/><path d="M22 180H338" stroke="#9AA8FF" stroke-width="2.5"/>${coin('SUN', sun[0], sun[1], 17 * Math.min(big, 1.3))}`
}
export const risingAt = (cu: number[]) => SIGN_NAMES[Math.floor(cu[1] / 30)]
const TH = (h: number) => `${h}${['th', 'st', 'nd', 'rd'][h > 3 ? 0 : h]}`
/** The return at 24 for two cities, side by side. */
export function twoPlaces(): string {
  const cell = (city: string, six: number[], h: number) => { const cu = starts(six); return `<div class="dstile"><small class="role">${city}</small><svg viewBox="20 36 320 288" aria-hidden="true">${houseWheel(cu, h, 1.7)}</svg><b>Sun in the ${TH(h)}</b><small>${risingAt(cu)} rising</small></div>` }
  return `<figure class="tmfig tmtwo"><figcaption>Frida Kahlo\u2019s return at 24, cast for two cities at the same moment</figcaption><div class="dstiles">${cell('Coyoac\u00e1n', RETURNS[24][2], RETURNS[24][3])}${cell('New York', ...NEW_YORK_24)}</div></figure>`
}
