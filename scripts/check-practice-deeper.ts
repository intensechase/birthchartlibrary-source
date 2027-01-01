// Lesson 34: checks lib/practice-deeper.ts against the site's engine. Run: npx tsx scripts/check-practice-deeper.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { DIGNITY_PLANETS, getDignity } from '@/lib/dignities'
import { ASC, CROWDS, CUSPS, RETRO, SPOTS } from '@/lib/practice-deeper'
import { SIGN_NAMES, toWholeSign } from '@/lib/redesign/astro'
;(async () => {
  const rows: [string, unknown, unknown][] = [], close = (a: number, b: number) => Math.abs(a - b) < 0.1
  const birth = await toJulianDay(1958, 8, 16, 12 + 5 / 60), sign = (l: number) => SIGN_NAMES[Math.floor(l / 30)]
  const c = await calculateBirthChart(birth, 43.5945, -83.8889), at = (x: typeof c, id: string) => x.planets.find(p => p.planet === id)! // 7:05 a.m. in Michigan, UTC-5
  rows.push(['rising', close(c.ascendant, ASC), true]); CUSPS.forEach((v, i) => rows.push([`house ${i + 1}`, close(c.houseCusps[i + 1], v), true]))
  for (const [id, lon, house] of SPOTS) rows.push([id, close(at(c, id).longitude, lon), true], [`${id} house`, at(c, id).house, house], [`${id} retrograde`, at(c, id).retrograde, RETRO.includes(id)])
  const w = toWholeSign(c)
  for (const [system, house, ids] of CROWDS) rows.push([`${system} ${house}`, (system === 'Placidus' ? c : w).planets.filter(p => p.house === house && SPOTS.some(s => s[0] === p.planet)).map(p => p.planet).sort().join(), [...ids].sort().join()])
  // Her sign groups hold on any birth time that day.
  for (const h of [5, 28.98]) { const d = await calculateBirthChart(await toJulianDay(1958, 8, 16, h), 43.5945, -83.8889); for (const [id, lon] of SPOTS) rows.push([`${id} sign at ${h}`, sign(at(d, id).longitude), sign(lon)]) }
  // "About average" and "19 percent, more than a third", over 100 years.
  let n = 0, marked = 0; const back: Record<string, number> = { MERCURY: 0, SATURN: 0 }
  for (let day = 0; day < 36525; day += 11) { const x = await calculateBirthChart(await toJulianDay(1930, 1, 1, 12) + day, 0, 0); n++; marked += DIGNITY_PLANETS.filter(p => getDignity(p, sign(at(x, p).longitude))).length; for (const p in back) if (at(x, p).retrograde) back[p]++ }
  rows.push(['dignities in an average chart', Math.round(marked / n), 3], ['Mercury retrograde, percent', Math.round(100 * back.MERCURY / n), 19], ['Saturn more than a third', back.SATURN / n > 1 / 3 && back.SATURN / n < 0.4, true])
  const bad = rows.filter(([, a, b]) => a !== b)
  bad.forEach(r => console.log('differs', ...r)); console.log(`${rows.length} facts; ${bad.length ? `${bad.length} WRONG` : 'all right'}`)
  process.exit(bad.length ? 1 : 0)
})()
