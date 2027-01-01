// Lesson 33: checks lib/vertex.ts against the site's engine, and that his Vertex lands on the overhead arch. Run: npx tsx scripts/check-vertex.ts
import { calculateBirthChart, houseForLongitude, toJulianDay } from '@/lib/swisseph/calculate'
import { HOUSE, LAT, MC, RISE, VENUS, VERTEX, sky } from '@/lib/vertex'
;(async () => {
  const c = await calculateBirthChart(await toJulianDay(1979, 6, 21, 21 + 31 / 60), LAT, -92.5366) // 4:31 p.m. Central daylight
  const rows: [string, number, number, number][] = [['Vertex', c.vertex!, VERTEX, 0.05], ['Rising', c.ascendant, RISE, 0.05], ['Midheaven', c.midheaven, MC, 0.05], ['Venus', c.planets.find(p => p.planet === 'VENUS')!.longitude, VENUS, 0.05],
    ['House', houseForLongitude(c.vertex!, c.houseCusps), HOUSE, 0], ['Off the arch', sky(VERTEX)[1], 0, 0.002], ['Rising above the ground', sky(RISE)[2], 0, 0.002]]
  const bad = rows.filter(([, a, b, t]) => Math.abs(a - b) > t)
  bad.forEach(r => console.log('differs', ...r)); console.log(`${rows.length} numbers; ${bad.length ? `${bad.length} WRONG` : 'all right'}; in the west ${sky(VERTEX)[0] < 0}`)
  process.exit(bad.length ? 1 : 0)
})()
