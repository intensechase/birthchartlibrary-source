// The life in lib/progressed-moon.ts against the site's engine, a few seconds: npx tsx scripts/check-progressed-moon.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { ENTERS, HOME, RETURNS, YEARLY, lonAt } from '@/lib/progressed-moon'
const BORN = Date.UTC(1995, 5, 5, 12)   // 8:00 a.m. in New York
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)
const moon = async (age: number) => {
  const t = new Date(BORN + age * 864e5)
  const c = await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600), 0, 0)
  return c.planets.find(p => p.planet === 'MOON')!.longitude
}
const worst = async (ages: number[], want: (i: number) => number) => Math.max(...(await Promise.all(ages.map(moon))).map((l, i) => off(l, want(i)))).toFixed(3)
;(async () => {
  console.log('each year, degrees off at most', await worst(YEARLY.map((_, i) => i), i => YEARLY[i]))
  const half = YEARLY.slice(1).map((_, i) => i + 0.5)
  console.log('half years', await worst(half, i => lonAt(half[i])))
  console.log('sign changes', await worst(ENTERS, i => 180 + i * 30), 'returns', await worst(RETURNS, () => HOME))
})()
