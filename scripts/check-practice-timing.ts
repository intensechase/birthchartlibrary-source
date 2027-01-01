// Lesson 47: checks lib/practice-timing.ts against the site's engine. Run: npx tsx scripts/check-practice-timing.ts
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { ASC, BIRTHDAY, BORN, BY_30, CROSSED, PATH, TO_LEO } from '@/lib/practice-timing'
import { SIGN_NAMES } from '@/lib/redesign/astro'
const near = (a: number, b: number) => ((a - b + 540) % 360) - 180, YEAR = 365.2425
;(async () => {
  const rows: [string, unknown, unknown][] = [], ok = (n: string, a: number, b: number, t = 0.03) => rows.push([`${n} (${a.toFixed(2)}, ${b})`, Math.abs(near(a, b)) <= t, true])
  const birth = await toJulianDay(1956, 7, 9, 18 + 17 / 60), c = await calculateBirthChart(birth, 37.978, -122.031) // 11:17 a.m. Pacific daylight
  const at = async (jd: number, id: string) => (await calculateBirthChart(jd, 0, 0)).planets.find(p => p.planet === id)!
  const born = (id: string) => c.planets.find(p => p.planet === id)!, sign = (l: number) => SIGN_NAMES[Math.floor(l / 30)]
  ok('rising', c.ascendant, ASC, 0.1); ok('Saturn', born('SATURN').longitude, BORN.SATURN); ok('Sun', born('SUN').longitude, BORN.SUN)
  rows.push(['Saturn sign', sign(born('SATURN').longitude), 'Scorpio'], ['Saturn house', born('SATURN').house, 3], ['Sun sign', sign(born('SUN').longitude), 'Cancer'])
  const jan = await toJulianDay(1985, 1, 1, 12)
  for (const [i, v] of PATH.entries()) ok(`1985 week ${i}`, (await at(jan + i * 7, 'SATURN')).longitude, v, 0.01)
  ok('birthday, almost 5 degrees behind', BORN.SATURN - (await at(jan + BIRTHDAY, 'SATURN')).longitude, 4.84, 0.05)
  /** Every day the planet is on a spot, as [year, age, backward]. */
  const hits = async (id: string, target: number, from: number, to: number, step: number) => {
    const out: { jd: number; year: number; age: number; back: boolean }[] = []; let was = near((await at(birth + from * YEAR, id)).longitude, target)
    for (let j = birth + from * YEAR + step; j < birth + to * YEAR; j += step) {
      const p = await at(j, id), v = near(p.longitude, target)
      if (was * v < 0 && Math.abs(v) < 20) out.push({ jd: j - step * Math.abs(v) / (Math.abs(v) + Math.abs(was)), year: new Date((j - 2440587.5) * 864e5).getUTCFullYear(), age: (j - step / 2 - birth) / YEAR, back: !!p.retrograde })
      was = v
    }
    return out
  }
  const years = (h: { year: number; age: number }[]) => h.map(x => `${x.year} at ${Math.floor(x.age)}`).join(', ')
  const back = await hits('SATURN', BORN.SATURN, 1, 70.5, 6), across = await hits('SATURN', BORN.SATURN - 180, 1, 70.5, 6)
  rows.push(['Saturn returns', years(back), '1985 at 28, 1985 at 28, 1985 at 29, 2014 at 58'], ['three passes', back.slice(0, 3).map(h => h.back).join(), 'false,true,false'],
    ['Saturn oppositions', years(across), '1971 at 14, 2000 at 43, 2000 at 44, 2001 at 44'], ['first Jupiter return', years(await hits('JUPITER', born('JUPITER').longitude, 1, 20, 4)), '1967 at 11, 1968 at 11, 1968 at 11'])
  back.slice(0, 3).forEach((h, i) => rows.push([`crossing ${i + 1}, day ${(h.jd - jan).toFixed(1)}`, Math.abs(h.jd - jan - CROSSED[i]) < 1.5, true]))
  ok('Sun 30 days on', (await at(birth + 30, 'SUN')).longitude, BORN.SUN + BY_30); rows.push(['August 8', new Date((birth + 30 - 2440587.5) * 864e5).toISOString().slice(5, 10), '08-08'])
  let d = 0; while (near((await at(birth + d, 'SUN')).longitude, BORN.SUN + TO_LEO) < 0) d += 0.05
  rows.push(['progressed Sun enters Leo at', Math.floor(d), 13], ['in the year', Math.floor(1956.52 + d), 1969], ['Sun at 3, moved', Math.round(near((await at(birth + 3, 'SUN')).longitude, BORN.SUN)), 3], ['Sun at 23, in Leo', Math.floor((await at(birth + 23, 'SUN')).longitude - 120), 9])
  for (let n = 1; n <= 70; n++) { const h = near((await at(await toJulianDay(1956 + n, 7, 9, 18.28), 'SUN')).longitude, BORN.SUN); if (Math.abs(h) > 1) rows.push([`solar return ${n} within a day`, h, 0]) }
  const bad = rows.filter(([, a, b]) => a !== b)
  bad.forEach(r => console.log('differs', ...r)); console.log(`${rows.length} facts; ${bad.length ? `${bad.length} WRONG` : 'all right'}`)
  process.exit(bad.length ? 1 : 0)
})()
