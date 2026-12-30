// The house lines in lib/house-sky.ts against the site's engine, a few seconds: npx tsx scripts/check-house-sky.ts (add "write" to print them)
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { DAY } from '@/lib/day-sky'
import { CUSPS } from '@/lib/birth-sky'
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)
// Frida's day in half hours. 8:30 a.m. local mean time in Coyoacan was 15:06:36 UT.
const at = async (i: number, lat = 19.35, lon = -99.16) => {
  const t = new Date(Date.UTC(1907, 6, 6, 15, 6, 36) + (i - 17) * 18e5)
  return (await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600), lat, lon)).houseCusps
}
;(async () => {
  const all = await Promise.all(DAY.map((_, i) => at(i)))
  if (process.argv[2] === 'write') { console.log(JSON.stringify(all.map(c => c.slice(2, 7).map(x => Math.round(x * 100) / 100)))); return }
  const { cuspsAt } = await import('@/lib/house-sky')
  let worst = 0
  all.forEach((c, i) => { const m = cuspsAt(i); for (let h = 1; h <= 12; h++) worst = Math.max(worst, off(c[h], m[h])) })
  const born = cuspsAt(17)
  console.log(`48 half hours, 12 house lines each: biggest gap ${worst.toFixed(2)} degrees; against Frida's stored chart ${Math.max(...CUSPS.slice(1).map((c, i) => off(c, born[i + 1]))).toFixed(2)}`)
})()
