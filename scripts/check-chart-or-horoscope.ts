// Lesson 2: checks lib/chart-or-horoscope.ts against the site's engine. Run: npx tsx scripts/check-chart-or-horoscope.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { LEOS } from '@/lib/chart-or-horoscope'
;(async () => {
  const at = async (jd: number, p: string) => (await calculateBirthChart(jd, 51.5, 0)).planets.find(x => x.planet === p)!.longitude - 120
  const born = [await toJulianDay(1943, 7, 26, 0.5), await toJulianDay(1995, 8, 21, 23.3)] // double summer time 1943, summer time 1995
  const start = await toJulianDay(2021, 6, 11, 12) // noon before the day Mars enters Leo
  const rows: [string, number, number, number][] = [['Mars not in Leo yet', Math.min(0, await at(start - 1, 'MARS')) < 0 ? 1 : 0, 1, 0]]
  for (const [i, p] of LEOS.entries()) {
    rows.push([`${p.name} Sun`, await at(born[i], 'SUN'), p.sun, 0.05], [`${p.name} day ${p.day}`, await at(start + p.day, 'MARS'), p.sun, 0.6])
  }
  const bad = rows.filter(([, a, b, t]) => Math.abs(a - b) > t)
  bad.forEach(r => console.log('differs', ...r)); console.log(`${rows.length} numbers; ${bad.length ? `${bad.length} WRONG` : 'all right'}`)
  process.exit(bad.length ? 1 : 0)
})()
