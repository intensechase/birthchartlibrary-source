// Writes lib/saturn-table.ts: where Saturn is every 10 days, from the same engine the charts use.
// The Saturn return calculator reads it in the browser, so no birth date is ever sent anywhere.
//   npx tsx scripts/build-saturn-table.ts          write the table
//   npx tsx scripts/build-saturn-table.ts --check  compare the finished table with the engine at 3,000 random moments
import fs from 'fs'
import { calculateBirthChart, toJulianDay } from '../lib/swisseph/calculate'

const DAY = 86400000, STEP = 10
const FROM = Date.UTC(1899, 0, 1), TO = Date.UTC(2121, 0, 1)

async function engine(ms: number): Promise<number> {
  const d = new Date(ms)
  const jd = await toJulianDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), (ms % DAY + DAY) % DAY / 3600000)
  return (await calculateBirthChart(jd, 0, 0)).planets.find(p => p.planet === 'SATURN')!.longitude
}

async function check() {
  const { saturnAt } = await import('../lib/saturn-return')
  let worst = 0
  for (let i = 0; i < 3000; i++) {
    const ms = Date.UTC(1900, 0, 1) + Math.random() * (Date.UTC(2120, 0, 1) - Date.UTC(1900, 0, 1))
    const d = Math.abs(((saturnAt(ms) - (await engine(ms)) + 540) % 360) - 180)
    if (d > worst) worst = d
  }
  console.log(`largest difference: ${worst.toFixed(5)} degrees`)
}

async function write() {
  const v: number[] = []
  let turns = 0, last = -1
  for (let ms = FROM; ms <= TO; ms += STEP * DAY) {
    const x = await engine(ms)
    if (last >= 0 && x < last - 180) turns++
    if (last >= 0 && x > last + 180) turns--
    last = x
    v.push(Math.round((x + turns * 360) * 1000))   // thousandths of a degree, counted on past 360
  }
  // Second differences are small whole numbers: two base-36 characters each, shifted to stay positive.
  let s = ''
  for (let i = 2; i < v.length; i++) {
    const d = v[i] - 2 * v[i - 1] + v[i - 2] + 648
    if (d < 0 || d > 1295) throw new Error(`difference out of range at ${i}`)
    s += d.toString(36).padStart(2, '0')
  }
  fs.writeFileSync('lib/saturn-table.ts', `// Made by scripts/build-saturn-table.ts. Don't edit by hand.
export const TABLE = { from: ${FROM}, stepDays: ${STEP}, first: ${v[0]}, second: ${v[1]}, diffs: '${s}' }
`)
  console.log(`${v.length} positions, ${s.length} characters`)
}
(process.argv.includes('--check') ? check() : write()).catch(e => { console.error(e); process.exit(1) })
