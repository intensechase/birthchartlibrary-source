import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'

// Lesson 32, the Part of Fortune (version A of three, 1/1): the distance from the Sun to the Moon, counted again from the rising degree.
// Simone Biles, born March 14, 1997, 6:02 a.m., Columbus, Ohio, rated AA. Numbers from the site's engine; check with scripts/check-fortune.ts.
const mod = (x: number) => ((x % 360) + 360) % 360
const f = (n: number) => Math.round(n * 10) / 10
export const SUN = 353.91, MOON = 65.63, RISE = 334.28
export const CUSPS = [0, 334.28, 20.75, 52.4, 75.82, 96.95, 120.54, 154.28, 200.75, 232.4, 255.82, 276.95, 300.54]
export const GAP = mod(MOON - SUN)
/** Where the point falls: our charts count Sun to Moon for everyone; the other rule turns that around for night births. */
export const FORTUNE = mod(RISE + GAP), BY_NIGHT = mod(RISE - GAP)
export const houseOf = (lon: number) => CUSPS.findIndex((c, h) => h > 0 && mod(lon - c) < mod(CUSPS[h % 12 + 1] - c))
export const signOf = (lon: number) => SIGN_NAMES[Math.floor(mod(lon) / 30)]

export const CREAM = '#F4E3A1', INK = '#12162E', RISING = '#9AA8FF'
/** The chart wheel's own symbol for the point, on a 24 grid. */
export const SYMBOL = 'M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M6 6L18 18M18 6L6 18'
export const symbol = `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${SYMBOL}"/></svg>`

// Drawing on a 360 square, with her rising degree at the left.
export const R0 = 142, R1 = 176
export const at = (lon: number, r: number): [number, number] => { const a = ((180 + lon - RISE) * Math.PI) / 180; return [f(180 + r * Math.cos(a)), f(180 - r * Math.sin(a))] }
export const arc = (a: number, w: number, r: number) => `M${at(a, r).join(' ')}A${r} ${r} 0 ${w > 180 ? 1 : 0} 0 ${at(a + w, r).join(' ')}`
export const pie = (a: number, w: number, r: number) => `M180 180L${arc(a, w, r).slice(1)}Z`
export const slice = (a: number, w: number, r: number, R: number) => `${arc(a, w, R)}L${at(a + w, r).join(' ')}A${r} ${r} 0 ${w > 180 ? 1 : 0} 1 ${at(a, r).join(' ')}Z`

/** Her point by both rules, side by side. Drawn as text, so the article needs no script for it. */
export function dayAndNight(): string {
  const pic = (lon: number, back: boolean) => {
    const sign = signOf(lon), i = SIGN_NAMES.indexOf(sign), c = GROUP_COLOR[ELEMENT_OF[sign]], p = at(lon, 104), s = at(i * 30 + 15, 159)
    return `<svg viewBox="0 0 360 360" aria-hidden="true"><circle cx="180" cy="180" r="${R1}" fill="#252C58"/><circle cx="180" cy="180" r="${R0}" fill="#141935"/><path d="${slice(i * 30, 30, R0, R1)}" fill="${c}"/>` +
      `<svg x="${f(s[0] - 15)}" y="${f(s[1] - 15)}" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${sign.toLowerCase()}"></use></svg>` +
      `<path d="M4 180H356" stroke="${RISING}" stroke-width="3"/><path d="${back ? pie(lon, GAP, 104) : pie(RISE, GAP, 104)}" fill="${CREAM}" fill-opacity=".24"/><path d="${back ? arc(lon, GAP, 104) : arc(RISE, GAP, 104)}" fill="none" stroke="${CREAM}" stroke-width="6"/>` +
      `<circle cx="${at(RISE, R0)[0]}" cy="180" r="12" fill="${RISING}" stroke="#141935" stroke-width="3"/><g transform="translate(${p[0]} ${p[1]})"><circle r="29" fill="${CREAM}" stroke="#141935" stroke-width="3"/><svg x="-21" y="-21" width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"><path d="${SYMBOL}"/></svg></g></svg>`
  }
  const where = (lon: number) => `${signOf(lon)}, ${houseOf(lon) === 2 ? '2nd' : '10th'} house`
  return `<div class="fatwo orpair fopair"><figcaption>Simone Biles was born before sunrise, so the two rules give her two different answers.</figcaption><div class="dstiles">` +
    `<div class="dstile">${pic(FORTUNE, false)}<b>${where(FORTUNE)}</b><small>The same rule for every birth. Our charts use this one.</small></div>` +
    `<div class="dstile">${pic(BY_NIGHT, true)}<b>${where(BY_NIGHT)}</b><small>The rule turned around for night births</small></div></div></div>`
}
