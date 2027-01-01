// Lesson 31: checks lib/lilith.ts against the site's engine. Run: npx tsx scripts/check-lilith.ts (about 10 seconds)
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { CHANGES, HAWN, HAWN_LILITH, HAWN_VENUS, lonAt, signAt } from '@/lib/lilith'
const sky = async (ms: number, lat = 0, lon = 0) => { const t = new Date(ms); return calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60), lat, lon) }
const where = async (ms: number) => (await sky(ms)).planets.find(p => p.planet === 'LILITH')!.longitude
;(async () => {
  let bad = 0, weeks = 0, off = 0
  for (let t = Date.UTC(1900, 0, 1, 12); t < Date.UTC(2035, 0, 1); t += 7 * 864e5, weeks++) {
    const l = await where(t)
    if (Math.floor(l / 30) !== signAt(t)) { bad++; console.log('sign differs', new Date(t).toISOString()) }
    off = Math.max(off, Math.abs(((l - lonAt(t) + 540) % 360) - 180))
  }
  for (const [d, s] of CHANGES.slice(1)) {
    const t = Date.parse(`${d}Z`), a = Math.floor(await where(t - 36e5) / 30), b = Math.floor(await where(t + 36e5) / 30)
    if (a === s || b !== s) { bad++; console.log('change differs', d, a, b, s) }
  }
  if (off > 1) bad++
  const h = await sky(Date.UTC(1945, 10, 21, 14, 20), 38.8951, -77.0364), at = (id: string) => h.planets.find(p => p.planet === id)!.longitude
  if (Math.abs(at('LILITH') - HAWN_LILITH) > 0.05 || Math.abs(at('VENUS') - HAWN_VENUS) > 0.05 || Math.abs(h.ascendant - HAWN.asc) > 0.2) { bad++; console.log('Goldie Hawn differs', at('LILITH'), at('VENUS'), h.ascendant) }
  console.log(`${weeks} weeks and ${CHANGES.length - 1} changes; ring at most ${off.toFixed(2)} degrees off; ${bad ? `${bad} WRONG` : 'all right'}`)
  process.exit(bad ? 1 : 0)
})()
