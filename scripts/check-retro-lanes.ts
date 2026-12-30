// Lesson 24's two-year chart (LANES in lib/passing-sky.ts) against the site's engine: npx tsx scripts/check-retro-lanes.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { LANES } from '@/lib/passing-sky'
const DAY = 86400000
;(async () => {
  let n = 0, bad = 0
  for (let t = Date.UTC(2027, 0, 1, 12); t < Date.UTC(2029, 0, 1); t += DAY) {
    const d = new Date(t), c = await calculateBirthChart(await toJulianDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 12), 0, 0)
    for (const [p, spans] of Object.entries(LANES)) {
      // The day it turns, and the day either side, can go either way.
      if (spans.flat().some(x => Math.abs(Date.parse(x) + DAY / 2 - t) <= DAY)) continue
      n++
      const said = spans.some(([a, b]) => t > Date.parse(a) && t < Date.parse(b))
      if (c.planets.find(x => x.planet === p)!.retrograde !== said) { bad++; if (bad < 20) console.log('WRONG', p, d.toISOString().slice(0, 10)) }
    }
  }
  console.log(`${n} planet days checked, ${bad} wrong`)
  process.exit(bad ? 1 : 0)
})()
