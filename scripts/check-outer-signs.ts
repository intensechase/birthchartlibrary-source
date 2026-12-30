// The sign changes in lib/outer-signs.ts against the site's engine: npx tsx scripts/check-outer-signs.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { OUTER, STAYS, PLUTO_PAIR } from '@/lib/outer-signs'
const DAY = 86400000
const sky = async (ms: number) => {
  const t = new Date(ms), c = await calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours()), 0, 0)
  return Object.fromEntries(c.planets.map(p => [p.planet, p.longitude])) as Record<string, number>
}
;(async () => {
  let n = 0, bad = 0
  for (const p of OUTER) for (const s of STAYS[p]) for (const at of [s.from + DAY, s.to - DAY]) {
    if (at < Date.UTC(1900, 0, 2) || at > Date.UTC(2059, 11, 30)) continue
    n++; if (Math.floor((await sky(at))[p] / 30) !== s.sign) { bad++; console.log('WRONG', p, new Date(at).toISOString(), s.sign) }
  }
  for (const p of PLUTO_PAIR) { const s = await sky(Date.parse(`${p.born} 17:00 UTC`)); console.log(p.born, 'Sun', s.SUN.toFixed(2), p.sun, 'Pluto', s.PLUTO.toFixed(2), p.pluto) }
  console.log(`${n} days checked, ${bad} wrong`)
})()
