// Compares lesson 38's picture (lib/mercury-sky.ts) with the site's planet engine: npx tsx scripts/check-mercury-sky.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { MARS_RETRO, marsLon } from '@/lib/passing-sky'
import { DAY, RETROS, mercuryAt, past, sunAt } from '@/lib/mercury-sky'

const engine = async (ms: number) => {
  const d = new Date(ms), jd = await toJulianDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours() + d.getUTCMinutes() / 60)
  const c = await calculateBirthChart(jd, 0, 0)
  return (id: string) => c.planets.find(p => p.planet === id)!
}
;(async () => {
  let worst = 0, bad = 0
  for (let t = Date.UTC(2026, 11, 1); t < Date.UTC(2029, 11, 31); t += 3 * DAY) {
    const sky = await engine(t)
    worst = Math.max(worst, Math.abs(past(mercuryAt(t).lon, sky('MERCURY').longitude)), Math.abs(past(sunAt(t).lon, sky('SUN').longitude)))
  }
  for (const x of RETROS) for (const [t, lon, back] of [[x.from, x.start, true], [x.to, x.end, false]] as const) {
    const [a, b, c] = [await engine(t - DAY / 8), await engine(t + DAY / 8), await engine(t)].map(s => s('MERCURY'))
    if (a.retrograde === back || b.retrograde !== back || Math.abs(past(c.longitude, lon)) > 0.02) { bad++; console.log('WRONG', new Date(t).toISOString()) }
  }
  for (let t = MARS_RETRO.from - 40 * DAY; t < MARS_RETRO.to + 40 * DAY; t += 2 * DAY) worst = Math.max(worst, Math.abs(past(marsLon(t), (await engine(t))('MARS').longitude)))
  for (const [t, lon, back] of [[MARS_RETRO.from, MARS_RETRO.start, true], [MARS_RETRO.to, MARS_RETRO.end, false]] as const) {
    const [a, b, c] = [await engine(t - DAY), await engine(t + DAY), await engine(t)].map(s => s('MARS'))
    if (a.retrograde === back || b.retrograde !== back || Math.abs(past(c.longitude, lon)) > 0.02) { bad++; console.log('WRONG Mars', new Date(t).toISOString()) }
  }
  console.log(`worst difference ${worst.toFixed(3)} degrees; ${RETROS.length * 2 + 2} turning points, ${bad} wrong`)
  process.exit(bad || worst > 0.05 ? 1 : 0)
})()
