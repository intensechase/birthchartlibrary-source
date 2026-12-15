/**
 * Celebrity seed script — Postgres direct (no Supabase)
 *
 * Usage:
 *   npx tsx scripts/seed-pg.ts                          # defaults to scripts/celebs.ts
 *   npx tsx scripts/seed-pg.ts scripts/my-batch.ts      # custom batch file
 *
 * Batch file format: export const celebs = [{ name, slug, birthDate, birthTime, birthCity, lat, lng, category, bio }, ...]
 */

import { readFileSync } from 'fs'
for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/)
  if (m) process.env[m[1].trim()] = m[2].trim()
}

import pg from 'pg'
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

async function main() {
  const { calculateBirthChart, toJulianDay } = await import('../lib/swisseph/calculate')
  const { fromZonedTime } = await import('date-fns-tz')
  const tzlookup = (await import('tz-lookup')).default

  const batchFile = process.argv[2] || './scripts/celebs.ts'
  const mod = await import(`../${batchFile}`)
  const celebs = mod.celebs || mod.default || []

  console.log(`\nSeeding ${celebs.length} celebrities from ${batchFile}\n`)
  let success = 0, skipped = 0, failed = 0

  for (const c of celebs) {
    try {
      const { rows } = await pool.query('SELECT id FROM celebrities WHERE slug = $1', [c.slug])
      if (rows.length > 0) { skipped++; continue }

      const tz = tzlookup(c.lat, c.lng)
      const utc = fromZonedTime(`${c.birthDate}T${c.birthTime || '12:00'}:00`, tz)
      const jd = await toJulianDay(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(), utc.getUTCHours() + utc.getUTCMinutes() / 60)
      const chart = await calculateBirthChart(jd, c.lat, c.lng)

      const sun = (chart.planets as any[]).find((p: any) => p.planet === 'SUN')
      const moon = (chart.planets as any[]).find((p: any) => p.planet === 'MOON')

      await pool.query(
        `INSERT INTO celebrities (name, slug, birth_date, birth_time, birth_city, birth_lat, birth_lng, timezone, chart_data, category, bio, sun_sign, moon_sign, rising_sign)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [c.name, c.slug, c.birthDate, c.birthTime || null, c.birthCity, c.lat, c.lng, tz,
         JSON.stringify(chart), c.category, c.bio, sun?.sign || null, moon?.sign || null, chart.ascendantSign || null]
      )
      console.log(`✓ ${c.name}`)
      success++
    } catch (err) {
      console.error(`✗ ${c.name}: ${err instanceof Error ? err.message : err}`)
      failed++
    }
  }

  console.log(`\n${success} added, ${skipped} skipped, ${failed} failed`)
  await pool.end()
}

main()
