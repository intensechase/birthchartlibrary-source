// lib/timing-tables.ts (lessons 37, 42, 44) against the site's engine, a few seconds: npx tsx scripts/check-timing-tables.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { NEAR, NEW_YORK_24, PROGRESSED, RETURNS, SKY } from '@/lib/timing-tables'
import { HER_SUN, HER_VENUS, near, placeOn } from '@/lib/timing-sky'
const D = 864e5
const cast = async (ms: number, la = 0, lo = 0) => { const t = new Date(ms); return calculateBirthChart(await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600), la, lo) }
const lon = async (ms: number, p: string) => (await cast(ms)).planets.find(q => q.planet === p)!.longitude
const most = (a: number[]) => Math.max(...a.map(Math.abs)).toFixed(2)
;(async () => {
  const T = Date.UTC(1943, 6, 1), B = Date.UTC(1990, 2, 10, 17), birth = Date.UTC(1907, 6, 6, 15, 6), S = await lon(birth, 'SUN')   // her exact Sun: 0.005 degrees off is 7 minutes, and turns the houses 2 degrees
  for (const p of Object.keys(SKY)) { const off: number[] = []; for (let d = 1; d < 366; d += 4) off.push(near(await lon(T + d * D, p), placeOn(p, d))); console.log('37', p, 'degrees off at most', most(off)) }
  for (const p of Object.keys(NEAR)) console.log('37', p, 'at each exact pass', most(await Promise.all(NEAR[p].hits.map(async h => near(await lon(T + h * D, p), HER_VENUS)))))
  for (const p of Object.keys(PROGRESSED)) console.log('42', p, most(await Promise.all(PROGRESSED[p].map(async (v, n) => near(await lon(B + n * D, p), v)))))
  const close: string[] = []
  let suns = 0, houses = 0, ny = 0
  for (let n = 0; n < RETURNS.length; n++) {
    let t = birth + n * 365.2422 * D
    if (n) for (let i = 0; i < 6; i++) t -= near(await lon(t, 'SUN'), S) / 0.9535 * D
    const c = await cast(t, 19.35, -99.16), sun = c.planets.find(p => p.planet === 'SUN')!
    suns = Math.max(suns, Math.abs(near(sun.longitude, HER_SUN))); RETURNS[n][2].forEach((v, i) => { houses = Math.max(houses, Math.abs(near(c.houseCusps[i + 1], v))) })
    if (sun.house !== RETURNS[n][3]) console.log('44 WRONG HOUSE at', n)
    const edge = Math.min(...c.houseCusps.slice(1, 13).map(v => Math.abs(near(sun.longitude, v)))); if (edge < 1) close.push(`${n} (${edge.toFixed(2)})`)
    if (n === 24) { const y = await cast(t, 40.71, -74.01); ny = Math.max(...NEW_YORK_24[0].map((v, i) => Math.abs(near(y.houseCusps[i + 1], v)))) }
  }
  console.log('44 within a degree of a house line, at', close.join(', '))
  console.log('44 Sun off by', suns.toFixed(3), 'house starts off by', houses.toFixed(2), 'New York', ny.toFixed(2))
})()
