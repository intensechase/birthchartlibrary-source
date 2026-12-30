import { widthOf } from '@/lib/house-sky'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'

// Lesson 28, "Intercepted signs" (owner 12/30): the article's own worked example, drawn. Placidus house starts with 28 degrees of
// Aries rising at 48 degrees north, and the same moment at the equator. Numbers only; check with scripts/check-intercepted.ts.
export const EXAMPLE = [0, 27.97, 62.36, 83.87, 102.7, 123.86, 154.52, 207.97, 242.36, 263.87, 282.7, 303.86, 334.52]
export const EQUATOR = [0, 14.99, 46.27, 75.07, 102.7, 131.34, 162.43, 194.99, 226.27, 255.07, 282.7, 311.34, 342.43]

const mod = (x: number) => ((x % 360) + 360) % 360
const f = (n: number) => Math.round(n * 10) / 10
export const signOf = (lon: number) => Math.floor(mod(lon) / 30)
/** How many houses start in each sign, counting only the first n houses. */
export const starts = (cusps: number[], n = 12) => SIGN_NAMES.map((_, s) => cusps.slice(1, n + 1).filter(c => signOf(c) === s).length)
/** Signs no house starts in, by number (Aries is 0). */
export const skipped = (cusps: number[]) => starts(cusps).flatMap((n, s) => (n ? [] : [s]))
/** The house a whole sign sits inside. */
export const holds = (cusps: number[], sign: number) => cusps.slice(1).findIndex((c, i) => mod(sign * 30 + 15 - c) < widthOf(cusps, i + 1)) + 1

/** The wheel as text: signs in `lit` are bright, with their houses, and the first `seen` house lines have a dot. */
export function interceptWheel(cusps: number[], lit: number[], seen = 0, houses = true, small = false): string {
  const at = (lon: number, r: number) => { const a = ((180 + lon - cusps[1]) * Math.PI) / 180; return [f(180 + r * Math.cos(a)), f(180 - r * Math.sin(a))] }
  const slice = (a: number, b: number, r: number, R: number) => `M${at(a, R).join(' ')}A${R} ${R} 0 0 0 ${at(b, R).join(' ')}L${at(b, r).join(' ')}A${r} ${r} 0 0 1 ${at(a, r).join(' ')}Z`
  const inside = houses ? lit.map(s => holds(cusps, s)) : []
  let o = ''
  for (let h = 1; h <= 12; h++) {
    const w = widthOf(cusps, h), p = at(cusps[h] + w / 2, 60), on = inside.includes(h)
    o += `<path d="${slice(cusps[h], cusps[h] + w, 44, 140)}" fill="${on ? '#5A63A8' : '#1C2245'}" stroke="#8E97D6" stroke-width="${small ? 3 : 1.5}"/>${small ? '' : `<text x="${p[0]}" y="${f(p[1] + 5.5)}" text-anchor="middle" font-size="15.5" font-weight="700" fill="#EEF0FA">${h}</text>`}`
  }
  SIGN_NAMES.forEach((name, s) => {
    const c = GROUP_COLOR[ELEMENT_OF[name]], on = lit.includes(s), p = at(s * 30 + 15, 159), size = small ? 31 : on ? 23 : 19
    o += `<path d="${slice(s * 30, s * 30 + 30, 140, 178)}" fill="#141935"/><path d="${slice(s * 30, s * 30 + 30, 140, 178)}" fill="${c}" fill-opacity="${on ? 0.95 : 0.26}" stroke="#0F1328" stroke-width="2"/><svg x="${f(p[0] - size / 2)}" y="${f(p[1] - size / 2)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${on ? '#12162E' : '#C3CBFF'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${name.toLowerCase()}"></use></svg>`
  })
  for (let h = 1; h <= seen; h++) { const p = at(cusps[h], 140); o += `<circle cx="${p[0]}" cy="${p[1]}" r="6.5" fill="#EEF0FA" stroke="#0F1328" stroke-width="2"/>` }
  return o
}

const range = (cusps: number[]) => { const w = [1, 2, 3, 4, 5, 6].map(h => Math.round(widthOf(cusps, h))); return `${Math.min(...w)} to ${Math.max(...w)} degrees` }
/** Two stills for the text: one moment at two latitudes. */
export const northPair = () => `<div class="fatwo orpair"><div class="dstiles">${([['At the equator', EQUATOR], ['48 degrees north', EXAMPLE]] as const).map(([name, c]) =>
  `<div class="dstile"><svg viewBox="0 0 360 360" role="img" aria-label="${name}: houses ${range(c)} wide">${interceptWheel(c, skipped(c), 0, true, true)}</svg><b>${name}</b><small>Houses ${range(c)} wide</small></div>`).join('')}</div></div>`
