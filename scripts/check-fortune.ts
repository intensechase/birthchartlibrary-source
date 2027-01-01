// Lesson 32: checks lib/fortune.ts against the site's engine. Run: npx tsx scripts/check-fortune.ts (a few seconds)
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { CUSPS, FORTUNE, MOON, RISE, SUN } from '@/lib/fortune'
;(async () => {
  const c = await calculateBirthChart(await toJulianDay(1997, 3, 14, 11 + 2 / 60), 39.9612, -82.9988) // 6:02 a.m. Eastern
  const lon = (id: string) => c.planets.find(p => p.planet === id)!.longitude
  const rows: [string, number, number, number][] = [['Sun', lon('SUN'), SUN, 0.02], ['Moon', lon('MOON'), MOON, 0.05], ['Rising', c.ascendant, RISE, 0.2], ['Part of Fortune', c.partOfFortune!, FORTUNE, 0.25],
    ...CUSPS.slice(1).map((x, i) => [`House ${i + 1}`, c.houseCusps[i + 1], x, 0.3] as [string, number, number, number])]
  const bad = rows.filter(([, a, b, tol]) => Math.abs(((a - b + 540) % 360) - 180) > tol)
  bad.forEach(r => console.log('differs', ...r))
  console.log(`${rows.length} numbers; ${bad.length ? `${bad.length} WRONG` : 'all right'}`)
  process.exit(bad.length ? 1 : 0)
})()
