// Lesson 12: checks lib/practice-basics.ts against the site's engine. Run: npx tsx scripts/check-practice-basics.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { SKIES, SWIFT_MOON, SWIFT_RISING } from '@/lib/practice-basics'
;(async () => {
  const cast = async (jd: number, lat: number, lon: number) => { const c = await calculateBirthChart(jd, lat, lon), p = (n: string) => c.planets.find(x => x.planet === n)!.longitude; return { asc: c.ascendant, sun: p('SUN'), moon: p('MOON') } }
  const rows: [string, number, number, number][] = []
  const b = await toJulianDay(1981, 9, 5, 2 + 47 / 60) // 9:47 p.m. Central daylight
  const charts = { zendaya: await cast(await toJulianDay(1996, 9, 2, 1 + 1 / 60), 37.9063, -122.065), beyonce: await cast(b, 29.7604, -95.3698), later: await cast(b + 10 / 1440, 29.7604, -95.3698) }
  for (const [k, c] of Object.entries(charts)) { const s = SKIES[k as 'zendaya']; rows.push([`${k} rising`, c.asc, s.asc!, 0.1], [`${k} Sun`, c.sun, s.sun, 0.05], [`${k} Moon`, c.moon, s.moon!, 0.05]) }
  const day = await toJulianDay(1989, 12, 13, 5), swift = (min: number) => cast(day + min / 1440, 40.334, -75.9477), sign = (x: number) => Math.floor(x / 30) // midnight Eastern
  const a = await swift(0), z = await swift(1440)
  rows.push(['Swift Sun at noon', (await swift(720)).sun, SKIES.swift.sun, 0.05], ['Swift Sun sign, start', sign(a.sun), 8, 0], ['Swift Sun sign, end', sign(z.sun), 8, 0], ['Swift Moon, start', a.moon, SWIFT_MOON.from, 0.05], ['Swift Moon, end', z.moon, SWIFT_MOON.to, 0.05],
    ['Moon before the turn', sign((await swift(SWIFT_MOON.turns - 1)).moon), 2, 0], ['Moon after the turn', sign((await swift(SWIFT_MOON.turns + 1)).moon), 3, 0])
  for (const [i, [at, s]] of SWIFT_RISING.entries()) { rows.push([`rising after ${at}`, sign((await swift(at + 2)).asc), s, 0]); if (i) rows.push([`rising before ${at}`, sign((await swift(at - 2)).asc), SWIFT_RISING[i - 1][1], 0]) }
  const bad = rows.filter(([, x, y, t]) => Math.abs(x - y) > t)
  bad.forEach(r => console.log('differs', ...r)); console.log(`${rows.length} numbers; ${bad.length ? `${bad.length} WRONG` : 'all right'}`)
  process.exit(bad.length ? 1 : 0)
})()
