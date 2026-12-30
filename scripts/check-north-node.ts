// Lesson 26: checks lib/north-node.ts against the site's engine. Run: npx tsx scripts/check-north-node.ts (about 10 seconds)
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { houseOf } from '@/lib/birth-sky'
import { CHANGES, FRIDA_NODE, signAt } from '@/lib/north-node'
const sky = async (ms: number) => { const t = new Date(ms); return (await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60), 0, 0)).planets }
const node = async (ms: number) => (await sky(ms)).find(p => p.planet === 'NORTH_NODE')!.longitude
;(async () => {
  let bad = 0, days = 0
  for (let t = Date.UTC(1900, 0, 1, 12); t < Date.UTC(2036, 0, 1); t += 7 * 864e5, days++) if (Math.floor(await node(t) / 30) !== signAt(t)) { bad++; console.log('sign differs', new Date(t).toISOString()) }
  for (const [d, s] of CHANGES.slice(1)) {
    const t = Date.parse(`${d}Z`), a = Math.floor(await node(t - 36e5) / 30), b = Math.floor(await node(t + 36e5) / 30)
    if (a === s || b !== s) { bad++; console.log('change differs', d, a, b, s) }
  }
  const p = await sky(Date.UTC(1907, 6, 6, 15, 7)), n = p.find(x => x.planet === 'NORTH_NODE')!.longitude, j = p.find(x => x.planet === 'JUPITER')!.longitude
  if (Math.abs(n - FRIDA_NODE) > 0.05 || houseOf(n) !== 11 || houseOf(n + 180) !== 5) { bad++; console.log('Frida differs', n, houseOf(n), houseOf(n + 180)) }
  console.log(`${days} weeks and ${CHANGES.length - 1} changes; Frida ${n.toFixed(2)}, ${(n - j).toFixed(2)} from Jupiter; ${bad ? `${bad} WRONG` : 'all right'}`)
  process.exit(bad ? 1 : 0)
})()
