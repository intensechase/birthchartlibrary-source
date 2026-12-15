/**
 * Calculate birth charts for celebrities already in the DB who are missing chart_data.
 * Geocodes their birth_city, calculates the chart, and updates the record.
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/calculate-missing-charts.ts
 *   node_modules/.bin/tsx scripts/calculate-missing-charts.ts --names "Jackie Kennedy,Liam Hemsworth"
 *   node_modules/.bin/tsx scripts/calculate-missing-charts.ts --limit 50
 *   node_modules/.bin/tsx scripts/calculate-missing-charts.ts --dry-run
 */

import { readFileSync, writeFileSync, existsSync } from 'fs'

if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) process.env[m[1].trim()] = m[2].trim()
  }
}

import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'BirthChartLibrary/1.0 (librarian@birthchartlibrary.com)'
const GEOCODE_CACHE_FILE = 'data/geocode-cache.json'

const geocodeCache: Record<string, { lat: number; lng: number } | null> =
  existsSync(GEOCODE_CACHE_FILE) ? JSON.parse(readFileSync(GEOCODE_CACHE_FILE, 'utf8')) : {}

function saveGeocodeCache() {
  writeFileSync(GEOCODE_CACHE_FILE, JSON.stringify(geocodeCache, null, 2))
}

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)) }

async function geocodeCity(city: string): Promise<{ lat: number; lng: number } | null> {
  if (city in geocodeCache) return geocodeCache[city]
  const params = new URLSearchParams({ q: city, format: 'json', limit: '1' })
  const controller = new AbortController()
  const fetchTimeout = setTimeout(() => controller.abort(), 15000)
  let res: Response
  try {
    res = await fetch(`${NOMINATIM_URL}?${params}`, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
      signal: controller.signal,
    })
  } catch {
    geocodeCache[city] = null; saveGeocodeCache(); return null
  } finally {
    clearTimeout(fetchTimeout)
  }
  // Nominatim rule: minimum 1.1s between requests
  await sleep(1100 + Math.random() * 400)
  if (!res.ok) { geocodeCache[city] = null; saveGeocodeCache(); return null }
  const results = await res.json()
  const coords = results.length
    ? { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) }
    : null
  geocodeCache[city] = coords
  saveGeocodeCache()
  return coords
}

async function main() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const limitArg = args.find(a => a.startsWith('--limit='))?.split('=')[1]
  const limit = limitArg ? parseInt(limitArg, 10) : null
  const namesArg = args.find(a => a.startsWith('--names='))?.split('=')[1]
  const nameFilter = namesArg ? namesArg.split(',').map(n => n.trim()) : null

  let whereClause = 'chart_data IS NULL AND birth_date IS NOT NULL AND birth_city IS NOT NULL'
  if (nameFilter) {
    const quoted = nameFilter.map(n => `'${n.replace(/'/g, "''")}'`).join(',')
    whereClause += ` AND name IN (${quoted})`
  }
  const limitClause = limit ? ` LIMIT ${limit}` : ''

  const { rows } = await pool.query(
    `SELECT id, name, birth_date, birth_time, birth_city, category, gender
     FROM celebrities WHERE ${whereClause} ORDER BY name${limitClause}`
  )

  console.log(`Calculating charts for ${rows.length} celebrities...\n`)

  const { calculateBirthChart, toJulianDay } = await import('../lib/swisseph/calculate')
  const { fromZonedTime } = await import('date-fns-tz')
  const tzlookup = (await import('tz-lookup')).default

  let updated = 0, skipped = 0, failed = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const prefix = `[${i + 1}/${rows.length}] ${row.name}`

    const coords = await geocodeCity(row.birth_city)
    if (!coords) {
      console.log(`${prefix} — skip (geocode failed: ${row.birth_city})`)
      skipped++
      continue
    }

    try {
      const tz = tzlookup(coords.lat, coords.lng)
      // birth_date comes as a JS Date from pg — format as YYYY-MM-DD string
      const dateStr = row.birth_date instanceof Date
        ? row.birth_date.toISOString().split('T')[0]
        : String(row.birth_date).split('T')[0]
      let chartTime: Date
      if (row.birth_time) {
        const [hh, mm] = row.birth_time.split(':').map(Number)
        chartTime = fromZonedTime(`${dateStr}T${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:00`, tz)
      } else {
        chartTime = fromZonedTime(`${dateStr}T12:00:00`, tz)
      }

      const jd = await toJulianDay(
        chartTime.getUTCFullYear(), chartTime.getUTCMonth() + 1, chartTime.getUTCDate(),
        chartTime.getUTCHours() + chartTime.getUTCMinutes() / 60
      )
      const chart = await calculateBirthChart(jd, coords.lat, coords.lng)
      const planets = (chart as any).planets as any[]
      const sunSign = planets.find((p: any) => p.planet === 'SUN')?.sign || null
      const moonSign = planets.find((p: any) => p.planet === 'MOON')?.sign || null
      const risingSign = (chart as any).ascendantSign || null

      if (dryRun) {
        console.log(`${prefix} — sun:${sunSign} moon:${moonSign} rising:${risingSign ?? '(no time)'}`)
        updated++
        continue
      }

      await pool.query(
        `UPDATE celebrities SET
           chart_data = $1::jsonb, birth_lat = $2, birth_lng = $3, timezone = $4,
           sun_sign = $5, moon_sign = $6, rising_sign = $7
         WHERE id = $8`,
        [JSON.stringify(chart), coords.lat, coords.lng, tz, sunSign, moonSign, risingSign, row.id]
      )
      console.log(`  ✓ ${prefix} — ${sunSign} Sun${risingSign ? ', ' + risingSign + ' Rising' : ''}`)
      updated++
    } catch (err) {
      console.error(`  ✗ ${prefix} — ${err instanceof Error ? err.message : err}`)
      failed++
    }
  }

  console.log(`\nDone. Updated: ${updated} | Skipped: ${skipped} | Failed: ${failed}`)
  await pool.end()
}

main()
