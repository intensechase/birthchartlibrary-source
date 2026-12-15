/**
 * Discover new celebrities from Wikidata born on a specific calendar date.
 * Finds notable people (>20 sitelinks) born on MM-DD not already in our DB.
 * Geocodes, calculates chart, and inserts them.
 *
 * Run: npx tsx scripts/discover-by-date.ts --date 04-28
 * Options:
 *   --date MM-DD        month-day to discover (required)
 *   --min-sitelinks N   minimum Wikipedia sitelinks (default: 20)
 *   --limit N           max to insert (default: 200)
 *   --dry-run           print without inserting
 */

import { readFileSync, existsSync } from 'fs'

if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) process.env[m[1].trim()] = m[2].trim()
  }
}

import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql'
const USER_AGENT = 'BirthChartLibrary/1.0 (librarian@birthchartlibrary.com)'

function toSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

async function geocodeCity(city: string): Promise<{ lat: number; lng: number } | null> {
  const params = new URLSearchParams({ q: city, format: 'json', limit: '1' })
  const res = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
  })
  if (!res.ok) return null
  const results = await res.json()
  if (!results.length) return null
  return { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) }
}

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)) }

// Query Wikidata for people born on a specific month-day (any year)
// Uses CONTAINS on the string value — much faster than MONTH()/DAY() functions
function buildQuery(mmDd: string, minSitelinks: number, limit: number): string {
  return `
    SELECT DISTINCT ?person ?personLabel ?birthDate ?birthPlaceLabel ?sitelinks WHERE {
      ?person wdt:P31 wd:Q5 ;
              wdt:P569 ?birthDate ;
              wikibase:sitelinks ?sitelinks .
      OPTIONAL { ?person wdt:P19 ?birthPlace .
                 ?birthPlace rdfs:label ?birthPlaceLabel .
                 FILTER(LANG(?birthPlaceLabel) = "en") }
      FILTER(CONTAINS(STR(?birthDate), "-${mmDd}T") || CONTAINS(STR(?birthDate), "-${mmDd}Z"))
      FILTER(?sitelinks >= ${minSitelinks})
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . }
    }
    ORDER BY DESC(?sitelinks)
    LIMIT ${limit}
  `
}

async function main() {
  const args = process.argv.slice(2)
  const dateArg = args.includes('--date') ? args[args.indexOf('--date') + 1] : null
  const dryRun = args.includes('--dry-run')
  const minSitelinks = args.includes('--min-sitelinks') ? parseInt(args[args.indexOf('--min-sitelinks') + 1]) : 20
  const limit = args.includes('--limit') ? parseInt(args[args.indexOf('--limit') + 1]) : 200

  if (!dateArg || !/^\d{2}-\d{2}$/.test(dateArg)) {
    console.error('Usage: npx tsx scripts/discover-by-date.ts --date MM-DD')
    process.exit(1)
  }

  const [mmStr, ddStr] = dateArg.split('-')
  const month = parseInt(mmStr, 10)
  const day = parseInt(ddStr, 10)

  console.log(`Querying Wikidata for people born on ${dateArg} (min sitelinks: ${minSitelinks})...`)

  const mmDd = `${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`
  const sparql = buildQuery(mmDd, minSitelinks, limit * 3) // fetch extra for dedup
  const url = `${WIKIDATA_SPARQL}?query=${encodeURIComponent(sparql)}&format=json`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
  })
  if (!res.ok) throw new Error(`SPARQL failed: ${res.status} ${await res.text()}`)
  const data = await res.json()
  const bindings: any[] = data?.results?.bindings || []

  console.log(`Wikidata returned ${bindings.length} results\n`)

  const { calculateBirthChart, toJulianDay } = await import('../lib/swisseph/calculate')
  const { fromZonedTime } = await import('date-fns-tz')
  const tzlookup = (await import('tz-lookup')).default

  let added = 0, skipped = 0, failed = 0

  for (const b of bindings) {
    if (added >= limit) break

    const name: string = b.personLabel?.value
    const birthDateRaw: string = b.birthDate?.value
    const birthCity: string | null = b.birthPlaceLabel?.value || null
    const sitelinks = parseInt(b.sitelinks?.value || '0')

    if (!name || !birthDateRaw || !birthCity) { skipped++; continue }

    const dateMatch = birthDateRaw.match(/(\d{4}-\d{2}-\d{2})/)
    if (!dateMatch) { skipped++; continue }
    const birthDate = dateMatch[1]

    // Verify month-day match (Wikidata sometimes has edge cases)
    if (birthDate.slice(5, 10) !== dateArg) { skipped++; continue }

    const slug = toSlug(name)
    if (!slug) { skipped++; continue }

    // Check if already in DB
    const { rows } = await pool.query(
      'SELECT id FROM celebrities WHERE slug=$1 OR name=$2',
      [slug, name]
    )
    if (rows.length > 0) {
      skipped++
      continue
    }

    // Geocode
    const coords = await geocodeCity(birthCity)
    if (!coords) {
      console.log(`  skip (geocode): ${name} — ${birthCity}`)
      skipped++
      await sleep(300)
      continue
    }

    // Chart calc (noon chart — no birth time yet, ADB scraper adds that later)
    let tz: string
    let chartData: object
    let sunSign: string | null = null
    let moonSign: string | null = null

    try {
      tz = tzlookup(coords.lat, coords.lng)
      const chartTime = fromZonedTime(`${birthDate}T12:00:00`, tz)
      const jd = await toJulianDay(
        chartTime.getUTCFullYear(), chartTime.getUTCMonth() + 1, chartTime.getUTCDate(),
        chartTime.getUTCHours() + chartTime.getUTCMinutes() / 60
      )
      const chart = await calculateBirthChart(jd, coords.lat, coords.lng)
      chartData = chart
      const planets = (chart as any).planets as any[]
      sunSign = planets.find((p: any) => p.planet === 'SUN')?.sign || null
      moonSign = planets.find((p: any) => p.planet === 'MOON')?.sign || null
    } catch (err) {
      console.log(`  skip (chart): ${name} — ${err instanceof Error ? err.message : err}`)
      failed++
      continue
    }

    if (dryRun) {
      console.log(`  would add: ${name} (${birthDate}, ${birthCity}, ${sitelinks} wikis) sun:${sunSign}`)
      added++
      continue
    }

    try {
      const result = await pool.query(
        `INSERT INTO celebrities
           (name, slug, birth_date, birth_city, birth_lat, birth_lng,
            timezone, chart_data, source, sun_sign, moon_sign)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
        [
          name, slug, birthDate, birthCity,
          coords.lat, coords.lng, tz,
          JSON.stringify(chartData), 'wikidata',
          sunSign, moonSign,
        ]
      )

      if (result.rows.length === 0) {
        skipped++ // conflict
      } else {
        console.log(`  ✓ ${name} (${birthDate}, ${birthCity}, ${sitelinks} wikis)`)
        added++
      }
    } catch (err) {
      console.error(`  ✗ ${name}: ${err instanceof Error ? err.message : err}`)
      failed++
    }

    await sleep(400)
  }

  await pool.end()
  console.log(`\nDone. Added: ${added} | Skipped: ${skipped} | Failed: ${failed}`)

  if (!dryRun && added > 0) {
    console.log(`\nNext steps:`)
    console.log(`  1. Update data/celebrities-no-birthtime.csv`)
    console.log(`     (re-export from DB, then run scrape-astrodatabank.ts --date ${dateArg})`)
    console.log(`  2. npx tsx scripts/enrich-celebrities.ts   (add bios)`)
  }
}

main().catch(console.error)
