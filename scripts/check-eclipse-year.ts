// The 2027 New and Full Moons in lib/eclipse-year.ts against the site's engine, a few seconds: npx tsx scripts/check-eclipse-year.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { YEAR } from '@/lib/eclipse-year'
const off = (a: number) => ((a + 180) % 360 + 360) % 360 - 180
const sky = async (ms: number) => {
  const t = new Date(ms), c = await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60), 0, 0)
  const lon = (p: string) => c.planets.find(x => x.planet === p)!.longitude
  return { sun: lon('SUN'), moon: lon('MOON'), node: lon('NORTH_NODE') }
}
;(async () => {
  const r = await Promise.all(YEAR.map(async m => {
    let t = Date.parse(`${m.iso}T12:00:00Z`)
    for (let n = 0; n < 6; n++) { const k = await sky(t); t -= off(k.moon - k.sun - (m.full ? 180 : 0)) / 12.19 * 864e5 }
    const k = await sky(t), a = (k.moon - k.node) * Math.PI / 180
    return { day: new Date(t).toISOString().slice(0, 10) === m.iso, up: Math.cos(a) > 0 === m.up > 0, lat: Math.abs(5.145 * Math.sin(a) - m.lat), lon: Math.abs(off(k.moon - m.lon)) }
  }))
  console.log(`${r.length} Moons: wrong dates ${r.filter(x => !x.day).length}, wrong direction ${r.filter(x => !x.up).length}, height off by ${Math.max(...r.map(x => x.lat)).toFixed(3)} at most, place off by ${Math.max(...r.map(x => x.lon)).toFixed(3)}`)
})()
