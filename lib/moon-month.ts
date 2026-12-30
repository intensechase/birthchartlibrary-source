// Lesson 11: the month after Frida Kahlo's birth (July 6, 1907, 8:30 a.m., Coyoacan). The Moon every half day from the
// site's own engine, and the Sun every two weeks; scripts/check-moon-month.ts compares them.
const mod = (x: number, n: number) => ((x % n) + n) % n
const MOON = [59.71, 65.71, 71.67, 77.61, 83.53, 89.43, 95.33, 101.22, 107.11, 113.01, 118.92, 124.85, 130.79, 136.76, 142.76, 148.8, 154.88, 161.01, 167.2,
  173.44, 179.75, 186.14, 192.61, 199.17, 205.82, 212.56, 219.41, 226.36, 233.4, 240.55, 247.8, 255.12, 262.53, 270, 277.52, 285.08, 292.65, 300.21, 307.76,
  315.26, 322.7, 330.07, 337.34, 344.53, 351.6, 358.56, 365.41, 372.15, 378.78, 385.3, 391.72, 398.05, 404.29, 410.46, 416.56, 422.6, 428.6]
const SUN = [103.38, 116.73, 130.11]

/** Days after her birth. By the last one the Moon is back where it started. */
export const LAST = 27.25
const along = (rows: number[], step: number, day: number) => {
  const i = Math.min(rows.length - 2, Math.max(0, Math.floor(day / step)))
  return rows[i] + (rows[i + 1] - rows[i]) * (day / step - i)
}
/** Counted on past 360, so the trail behind the Moon can be drawn from it. */
export const moonAt = (day: number) => along(MOON, 0.5, day)
export const sunAt = (day: number) => along(SUN, 14, day)
export const signOf = (lon: number) => Math.floor(mod(lon, 360) / 30)

/** The day the Moon reaches a longitude counted from 0 at her Aries (60 is Gemini, 390 is Taurus the second time). */
export function dayOf(lon: number): number {
  const i = Math.min(MOON.length - 2, Math.max(0, MOON.findIndex((m, n) => m <= lon && MOON[n + 1] > lon)))
  return (i + (lon - MOON[i]) / (MOON[i + 1] - MOON[i])) / 2
}

/** One block for each sign the Moon is in: thirteen, since it starts and ends in Taurus. */
export const MOON_BLOCKS: { sign: number; from: number; to: number }[] = (() => {
  const edges = [0, ...Array.from({ length: 12 }, (_, i) => dayOf(60 + i * 30)), LAST]
  return edges.slice(1).map((to, i) => ({ sign: (i + 1) % 12, from: edges[i], to }))
})()

export const dateAt = (day: number) => new Date(Date.UTC(1907, 6, 6, 8, 30) + day * 864e5).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })

/** On her birthday the Moon moved from Taurus to Gemini at 9:04 a.m., in minutes after midnight. She was born at 510. */
export const FRIDA_CHANGE = 544
