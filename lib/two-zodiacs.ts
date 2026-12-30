import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { ASC, BODIES } from '@/lib/birth-sky'

// Lesson 30: the Sun by birthday, and the gap between the tropical and sidereal zodiacs. The Sun every five days of 1990 (noon UT) and
// the gap (Lahiri, the standard the article names) are from the site's own engine; scripts/check-two-zodiacs.ts compares them.
const SUN = [280.81, 285.91, 291, 296.1, 301.19, 306.27, 311.35, 316.43, 321.49, 326.54, 331.59, 336.62, 341.65, 346.65, 351.65, 356.63, 361.6, 366.56, 371.5, 376.43, 381.34, 386.24, 391.12, 395.99, 400.86, 405.7, 410.54, 415.36, 420.18, 424.98, 429.78, 434.57, 439.35, 444.13, 448.9, 453.68, 458.45, 463.21, 467.98, 472.75, 477.52, 482.29, 487.07, 491.86, 496.65, 501.44, 506.25, 511.07, 515.9, 520.73, 525.58, 530.44, 535.32, 540.21, 545.11, 550.02, 554.95, 559.89, 564.85, 569.82, 574.81, 579.81, 584.82, 589.84, 594.88, 599.92, 604.98, 610.04, 615.12, 620.2, 625.28, 630.38, 635.47, 640.57]
const mod = (x: number, n = 360) => ((x % n) + n) % n
const f = (n: number) => Math.round(n * 10) / 10

/** The gap in 1990, about the middle of living readers. */
export const GAP = 23.72
export const FRIDA_GAP = 22.57
export const FRIDA_DAY = 186   // July 6
export const DAYS = 364        // the last day, counted from January 1 as 0

/** Counted on past 360, so it only ever grows. */
export function sunOn(day: number): number {
  const i = Math.min(SUN.length - 2, Math.max(0, Math.floor(day / 5)))
  return SUN[i] + (SUN[i + 1] - SUN[i]) * (day / 5 - i)
}
/** The day the Sun is at a longitude, 0 to 360. */
export function dayAt(lon: number): number {
  const want = SUN[0] + mod(lon - SUN[0]), i = Math.min(SUN.length - 2, SUN.findIndex((s, n) => s <= want && SUN[n + 1] > want))
  return Math.min(DAYS, Math.round((i + (want - SUN[i]) / (SUN[i + 1] - SUN[i])) * 5))
}
export const signOf = (lon: number) => Math.floor(mod(lon) / 30)
// How near a sign's edge the answer can depend on the year and time of birth, for anyone born 1940 to 2025.
const NEAR = 1.6
const nearEdge = (lon: number) => { const d = mod(lon, 30); return d < NEAR || d > 30 - NEAR }
export function bothSigns(day: number) {
  const lon = sunOn(day), star = lon - GAP
  return { lon: mod(lon), degree: Math.floor(mod(lon, 30)), tropical: signOf(lon), sidereal: signOf(star), same: signOf(lon) === signOf(star), close: nearEdge(lon) || nearEdge(star) }
}
export const dateOf = (day: number) => new Date(Date.UTC(1990, 0, 1 + day)).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })

/** Runs of birthdays that keep their sign: about a week at the end of each sign. */
export const KEEPS: { from: number; to: number }[] = (() => {
  const out: { from: number; to: number }[] = []
  for (let d = 0; d <= DAYS; d++) if (bothSigns(d).same) { const last = out[out.length - 1]; if (last && last.to === d - 1) last.to = d; else out.push({ from: d, to: d }) }
  return out
})()

/** Frida Kahlo's points in both zodiacs. */
export const FRIDA_BOTH = [...BODIES.map(b => ({ id: b.id as string, lon: b.lon })), { id: 'RISING', lon: ASC }].map(p => ({ id: p.id, tropical: SIGN_NAMES[signOf(p.lon)], sidereal: SIGN_NAMES[signOf(p.lon - FRIDA_GAP)] }))

// Stills, drawn as text so the article needs no script for them.
const at = (deg: number, r: number) => { const a = (180 + deg) * Math.PI / 180; return `${f(100 + r * Math.cos(a))} ${f(100 - r * Math.sin(a))}` }
const slice = (a: number, r: number, R: number) => `M${at(a, R)}A${R} ${R} 0 0 0 ${at(a + 30, R)}L${at(a + 30, r)}A${r} ${r} 0 0 1 ${at(a, r)}Z`
function dial(gap: number, label: string): string {
  const ring = (off: number, r: number, R: number) => SIGN_NAMES.map((s, i) => `<path d="${slice(i * 30 + off, r, R)}" fill="${i ? '#252C58' : GROUP_COLOR.Fire}" stroke="#1C2245" stroke-width="2"/>`).join('')
  const mark = (off: number, r: number) => { const [x, y] = at(15 + off, r).split(' ').map(Number); return `<svg x="${f(x - 9)}" y="${f(y - 9)}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#aries"/></svg>` }
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${label}">${ring(0, 74, 98)}${ring(gap, 47, 71)}${mark(0, 86)}${mark(gap, 59)}</svg>`
}
/** Where Aries starts in each zodiac, when they lined up and now. */
export const gapPair = () => `<figure class="fatwo orpair"><figcaption>Aries, lit in both. Outer ring: the seasons. Inner ring: the stars.</figcaption><div class="dstiles">${[[0, 'Around the year 285', 'Lined up'], [24, 'Now', '24\u00b0 apart']].map(([g, when, say]) =>
  `<div class="dstile">${dial(g as number, `${when}: ${say}`)}<small class="role">${when}</small><b>${say}</b></div>`).join('')}</div></figure>`
/** Frida's Sun, Moon, and rising sign, first in one zodiac and then the other. */
export const fridaBoth = () => `<figure class="fathree tzfrida"><figcaption>Frida Kahlo in both zodiacs. Her Sun moves back a sign, and her Moon and rising sign keep theirs.</figcaption><div class="dstiles">${[['SUN', 'Sun'], ['MOON', 'Moon'], ['RISING', 'Rising']].map(([id, name]) => {
  const p = FRIDA_BOTH.find(x => x.id === id)!, tint = (s: string) => GROUP_COLOR[ELEMENT_OF[s]]
  return `<div class="dstile"><small class="role" style="color:${DISC[id]}">${name}</small><b style="--k:${tint(p.tropical)}">${p.tropical}</b><small>${p.tropical === p.sidereal ? 'stays' : 'becomes'}</small><b style="--k:${tint(p.sidereal)}">${p.sidereal}</b></div>`
}).join('')}</div></figure>`
