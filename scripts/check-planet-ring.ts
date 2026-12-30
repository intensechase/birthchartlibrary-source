// The numbers in lib/planet-ring.ts against the site's engine, a few seconds: npx tsx scripts/check-planet-ring.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { RING, VISITED } from '@/lib/planet-ring'
const DAY = 86400000, START = Date.UTC(1907, 6, 6, 15, 7), END = Date.UTC(1908, 6, 6, 15, 7)
const sky = async (ms: number) => {
  const t = new Date(ms), c = await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60), 0, 0)
  return Object.fromEntries(c.planets.map(p => [p.planet, p.longitude])) as Record<string, number>
}
;(async () => {
  let bad = 0
  const born = await sky(START), seen: Record<string, Set<number>> = Object.fromEntries(RING.map(p => [p.id, new Set<number>()]))
  for (const p of RING) if (Math.abs(born[p.id] - p.lon) > 0.02) { bad++; console.log('WRONG place', p.id, born[p.id], p.lon) }
  for (let t = START; t <= END; t += DAY / 2) { const s = await sky(t); for (const p of RING) seen[p.id].add(Math.floor(s[p.id] / 30)) }
  for (const p of RING) if (seen[p.id].size !== VISITED[p.id]) { bad++; console.log('WRONG count', p.id, seen[p.id].size, VISITED[p.id]) }
  console.log(`10 places and 10 counts checked, ${bad} wrong`)
})()
