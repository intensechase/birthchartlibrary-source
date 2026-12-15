/**
 * Recompute the stored LILITH entry in chart_data as MEAN Black Moon Lilith.
 *
 * Until 2026-11-21 lib/swisseph/calculate.ts asked Swiss Ephemeris for body 13
 * (SE_OSCU_APOG, "true" Lilith) while the method page says mean Lilith (body 12).
 * Checked against Astrodienst's 2027 printed ephemeris: body 12 matches it.
 *
 * Only the LILITH object changes (longitude, sign, signDegree, house, retrograde).
 * The birth moment is recovered from each chart's own stored Moon, so a stored
 * chart's time zone handling is kept exactly as it was.
 *
 * Usage (DB tunnel on 5434 for reads):
 *   npx tsx scripts/fix-lilith-mean.ts                 # dry run, prints a summary
 *   npx tsx scripts/fix-lilith-mean.ts --apply         # writes (owner OK required)
 *   DB_PORT=5434 overrides the port in DATABASE_URL
 */
import pg from 'pg'
import { config } from 'dotenv'
import { SWEPH_WASM_DATA_URL } from '../lib/swisseph/wasm-data'
import { houseForLongitude } from '../lib/swisseph/calculate'

config({ path: '.env.local', quiet: true })
const APPLY = process.argv.includes('--apply')
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']

async function main() {
  const SwissEPH = (await import('sweph-wasm')).default
  const swe: any = await SwissEPH.init(SWEPH_WASM_DATA_URL)
  const FLAGS = 4 | 256 // same as the site: Moshier + speed
  const moonAt = (jd: number) => swe.swe_calc_ut(jd, 1, FLAGS) as number[]

  // Find the moment whose Moon matches the stored Moon, starting from noon UT of the birth date.
  function solveJd(dateIso: string, moonLon: number): number | null {
    const d = new Date(dateIso)
    let jd = swe.swe_julday(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 12, 1)
    for (let i = 0; i < 12; i++) {
      const [lon, , , speed] = moonAt(jd)
      let diff = moonLon - lon
      if (diff > 180) diff -= 360
      if (diff < -180) diff += 360
      if (Math.abs(diff) < 1e-6) return jd
      jd += diff / speed
    }
    const [lon] = moonAt(jd)
    let diff = Math.abs(moonLon - lon); if (diff > 180) diff = 360 - diff
    return diff < 0.001 ? jd : null
  }

  let url = process.env.DATABASE_URL!
  if (process.env.DB_PORT) url = url.replace(/:(\d+)\//, `:${process.env.DB_PORT}/`)
  const db = new pg.Client({ connectionString: url })
  await db.connect()

  for (const table of ['celebrities', 'birth_charts']) {
    const { rows } = await db.query(
      `SELECT id, birth_date, chart_data FROM ${table} WHERE chart_data::text LIKE '%LILITH%'`)
    let changed = 0, signChanged = 0, houseChanged = 0, failed = 0, maxShift = 0
    const samples: string[] = []
    for (const r of rows) {
      const cd = typeof r.chart_data === 'string' ? JSON.parse(r.chart_data) : r.chart_data
      const moon = cd.planets?.find((p: any) => p.planet === 'MOON')
      const lil = cd.planets?.find((p: any) => p.planet === 'LILITH')
      if (!moon || !lil || !r.birth_date) { failed++; continue }
      const jd = solveJd(new Date(r.birth_date).toISOString(), moon.longitude)
      if (jd === null) { failed++; continue }
      const [lon, , , speed] = swe.swe_calc_ut(jd, 12, FLAGS)
      const sign = SIGNS[Math.floor(lon / 30) % 12]
      const house = Array.isArray(cd.houseCusps) && cd.houseCusps.length >= 13 ? houseForLongitude(lon, cd.houseCusps) : lil.house
      let shift = Math.abs(lon - lil.longitude); if (shift > 180) shift = 360 - shift
      maxShift = Math.max(maxShift, shift)
      if (sign !== lil.sign) signChanged++
      if (house !== lil.house) houseChanged++
      if (samples.length < 6 && sign !== lil.sign) samples.push(`  id ${r.id}: ${lil.sign} ${lil.signDegree.toFixed(1)}° h${lil.house} -> ${sign} ${(lon % 30).toFixed(1)}° h${house}`)
      Object.assign(lil, { longitude: lon, sign, signDegree: lon % 30, house, retrograde: speed < 0 })
      changed++
      if (APPLY) await db.query(`UPDATE ${table} SET chart_data = $1 WHERE id = $2`, [JSON.stringify(cd), r.id])
    }
    console.log(`\n${table}: ${rows.length} charts with Lilith, ${changed} recomputed, ${failed} skipped`)
    console.log(`  sign changes ${signChanged}, house changes ${houseChanged}, largest move ${maxShift.toFixed(1)}°`)
    samples.forEach(s => console.log(s))
  }
  console.log(APPLY ? '\nAPPLIED.' : '\nDry run only. Nothing written.')
  await db.end()
}
main().catch(e => { console.error(e); process.exit(1) })
