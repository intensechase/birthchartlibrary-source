// The month in lib/moon-month.ts against the site's engine, a few seconds: npx tsx scripts/check-moon-month.ts (add "write" to print the rows)
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
const BORN = Date.UTC(1907, 6, 6, 15, 6, 36), DAY = 864e5   // 8:30 a.m. local mean time in Coyoacan
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)
const sky = async (d: number) => {
  const t = new Date(BORN + d * DAY)
  const c = await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600), 19.35, -99.16)
  const lon = (p: string) => c.planets.find(x => x.planet === p)!.longitude
  return [lon('MOON'), lon('SUN')]
}
;(async () => {
  if (process.argv[2] === 'write') {
    const rows = await Promise.all(Array.from({ length: 57 }, (_, i) => sky(i / 2)))
    console.log(JSON.stringify(rows.map(r => Math.round(r[0] * 100) / 100)), JSON.stringify([0, 28, 56].map(i => Math.round(rows[i][1] * 100) / 100)))
    return
  }
  const { LAST, MOON_BLOCKS, FRIDA_CHANGE, moonAt, sunAt } = await import('@/lib/moon-month')
  const at = Array.from({ length: 220 }, (_, i) => i * LAST / 219), real = await Promise.all(at.map(sky))
  console.log(`220 moments: Moon off by ${Math.max(...at.map((d, i) => off(moonAt(d), real[i][0]))).toFixed(3)} degrees at most, Sun ${Math.max(...at.map((d, i) => off(sunAt(d), real[i][1]))).toFixed(3)}`)
  const edges = await Promise.all(MOON_BLOCKS.slice(1).map(b => sky(b.from)))
  console.log(`${edges.length} sign changes, off by ${Math.max(...edges.map(e => off(e[0] % 30, 0) > 15 ? 30 - e[0] % 30 : e[0] % 30)).toFixed(3)} degrees at most`)
  const f = await sky((FRIDA_CHANGE - 510) / 1440)
  console.log(`Frida's day: at minute ${FRIDA_CHANGE} the Moon is at ${f[0].toFixed(3)} (Gemini begins at 60)`)
})()
