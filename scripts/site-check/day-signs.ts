// Site checker: for people with no birth time, each body's sign at the start and the end
// of the birth day. Read only. Run after dump.cjs:  npx tsx scripts/site-check/day-signs.ts
import fs from 'fs'
import { buildChart } from '../../lib/swisseph/buildChart'

const DIR = 'C:/Projects/_private/bcl-check/'
interface Person { slug: string; d: string; t: string | null; lat: number | null; lng: number | null }
;(async () => {
  const people = (JSON.parse(fs.readFileSync(DIR + 'db.json', 'utf8')).people as Person[]).filter(p => !p.t)
  const out: Record<string, Record<string, [string, string]>> = {}
  let skipped = 0
  for (const p of people) {
    if (p.lat === null || p.lng === null) { skipped++; continue }
    const [a, z] = [await buildChart(p.d, '00:00', p.lat, p.lng), await buildChart(p.d, '23:59', p.lat, p.lng)]
    out[p.slug] = Object.fromEntries(a.chartData.planets.map(x => [x.planet, [x.sign, z.chartData.planets.find(y => y.planet === x.planet)!.sign] as [string, string]]))
  }
  fs.writeFileSync(DIR + 'day-signs.json', JSON.stringify(out))
  const moved = Object.values(out).filter(o => Object.values(o).some(([x, y]) => x !== y)).length
  console.log('untimed', people.length, 'no coordinates', skipped, 'with a sign that changed', moved, 'Moon', Object.values(out).filter(o => o.MOON[0] !== o.MOON[1]).length)
  process.exit(0)
})()
