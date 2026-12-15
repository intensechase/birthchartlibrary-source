/**
 * Import newly discovered AstroDatabank celebrities into the DB.
 * Reads data/discovered-celebrities.json (output of discover-from-astrodatabank.ts).
 * Geocodes each birth place, calculates chart, inserts into DB.
 *
 * Run: npx tsx scripts/import-discovered-celebrities.ts
 * Options:
 *   --dry-run        show what would be inserted, skip DB writes
 *   --all-ratings    import all Rodden ratings (default: AA/A/B only)
 *   --date 04-28     only process entries whose birthDate matches MM-DD
 */

import { readFileSync, writeFileSync, existsSync } from 'fs'

if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) process.env[m[1].trim()] = m[2].trim()
  }
}

import pg from 'pg'
// Shape of one row in the input file (written by the separate discovery step).
interface DiscoveredCelebrity {
  adbUrl: string
  adbName: string
  name: string
  birthDate: string
  birthCity: string
  birthTime: string | null
  roddenRating: string
  imported: boolean
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'BirthChartLibrary/1.0 (librarian@birthchartlibrary.com)'
const TRUSTED_RATINGS = new Set(['AA', 'A', 'B'])
const IN_FILE = 'data/discovered-celebrities.json'
const GEOCODE_CACHE_FILE = 'data/geocode-cache.json'

// Persist cache across runs so we never re-geocode the same city
const geocodeCache: Record<string, { lat: number; lng: number } | null> =
  existsSync(GEOCODE_CACHE_FILE) ? JSON.parse(readFileSync(GEOCODE_CACHE_FILE, 'utf8')) : {}

function saveGeocodeCache() {
  writeFileSync(GEOCODE_CACHE_FILE, JSON.stringify(geocodeCache, null, 2))
}

function toSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

async function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)) }

const GEOCODE_FALLBACK: Record<string, { lat: number; lng: number }> = {
  'Noodpeene, France':         { lat: 50.8167, lng: 2.5333 },
  'Fontaine-la-Guyon, France': { lat: 48.5167, lng: 1.3833 },
}

async function geocodeCity(city: string): Promise<{ lat: number; lng: number } | null> {
  // Return cached result without hitting Nominatim
  if (city in geocodeCache) return geocodeCache[city]
  // Static fallback for cities Nominatim consistently fails on
  if (city in GEOCODE_FALLBACK) {
    geocodeCache[city] = GEOCODE_FALLBACK[city]; saveGeocodeCache(); return GEOCODE_FALLBACK[city]
  }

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
  // Nominatim rule: 1 req/sec minimum — randomized 2-10s looks natural and stays well within limits
  await sleep(2000 + Math.random() * 8000)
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
  const allRatings = args.includes('--all-ratings')
  const dateFilter = args.includes('--date') ? args[args.indexOf('--date') + 1] : null

  if (!existsSync(IN_FILE)) {
    console.error(`${IN_FILE} not found. Run discover-from-astrodatabank.ts first.`)
    process.exit(1)
  }

  const discovered: Record<string, DiscoveredCelebrity> = JSON.parse(readFileSync(IN_FILE, 'utf8'))
  const entries = Object.values(discovered).filter(e => {
    if (e.imported) return false
    if (!allRatings && !TRUSTED_RATINGS.has(e.roddenRating)) return false
    if (dateFilter && e.birthDate.slice(5, 10) !== dateFilter) return false
    return true
  })

  console.log(`${entries.length} unimported entries to process`)
  if (dryRun) console.log('(DRY RUN — no DB writes)\n')

  const { calculateBirthChart, toJulianDay } = await import('../lib/swisseph/calculate')
  const { fromZonedTime } = await import('date-fns-tz')
  const tzlookup = (await import('tz-lookup')).default

  let added = 0, skipped = 0, failed = 0
  const newSlugs: string[] = []

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]
    const prefix = `[${i + 1}/${entries.length}] ${e.name}`

    // Dedup check
    const slug = toSlug(e.name)
    if (!slug) { console.log(`${prefix} — skip (no slug)`); skipped++; continue }

    if (!dryRun) {
      const { rows } = await pool.query(
        'SELECT id FROM celebrities WHERE slug=$1 OR name=$2',
        [slug, e.name]
      )
      if (rows.length > 0) {
        console.log(`${prefix} — already in DB, skip`)
        discovered[e.adbUrl].imported = true
        skipped++
        continue
      }
    }

    // Geocode (1.1s delay + local cache built into geocodeCity)
    const coords = await geocodeCity(e.birthCity)
    if (!coords) {
      console.log(`${prefix} — skip (geocode failed: ${e.birthCity})`)
      skipped++
      continue
    }

    // Chart calc
    let tz: string
    let chartData: object
    let sunSign: string | null = null
    let moonSign: string | null = null
    let risingSign: string | null = null

    try {
      tz = tzlookup(coords.lat, coords.lng)

      let chartTime: Date
      if (e.birthTime) {
        const [hh, mm] = e.birthTime.split(':').map(Number)
        chartTime = fromZonedTime(`${e.birthDate}T${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:00`, tz)
      } else {
        chartTime = fromZonedTime(`${e.birthDate}T12:00:00`, tz)
      }

      const jd = await toJulianDay(
        chartTime.getUTCFullYear(), chartTime.getUTCMonth() + 1, chartTime.getUTCDate(),
        chartTime.getUTCHours() + chartTime.getUTCMinutes() / 60
      )
      const chart = await calculateBirthChart(jd, coords.lat, coords.lng)
      chartData = chart

      const planets = (chart as any).planets as any[]
      sunSign = planets.find((p: any) => p.planet === 'SUN')?.sign || null
      moonSign = planets.find((p: any) => p.planet === 'MOON')?.sign || null
      risingSign = (chart as any).ascendantSign || null
    } catch (err) {
      console.log(`${prefix} — skip (chart calc failed: ${err instanceof Error ? err.message : err})`)
      failed++
      continue
    }

    const meta = JSON.stringify({
      rodden_rating: e.roddenRating,
      adb_url: e.adbUrl,
    })

    if (dryRun) {
      console.log(`${prefix} — ${e.birthDate} ${e.birthTime ?? '??:??'} ${e.birthCity} (${e.roddenRating}) sun:${sunSign}`)
      added++
      continue
    }

    try {
      await pool.query(
        `INSERT INTO celebrities
           (name, slug, birth_date, birth_time, birth_city, birth_lat, birth_lng,
            timezone, chart_data, source, metadata, sun_sign, moon_sign, rising_sign)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14)
         ON CONFLICT (slug) DO NOTHING`,
        [
          e.name, slug, e.birthDate, e.birthTime, e.birthCity,
          coords.lat, coords.lng, tz,
          JSON.stringify(chartData), 'AstroDatabank', meta,
          sunSign, moonSign, risingSign,
        ]
      )
      discovered[e.adbUrl].imported = true
      console.log(`  ✓ ${prefix} — ${e.birthDate} ${e.birthCity} ${e.birthTime ?? '(no time)'} (${e.roddenRating})`)
      newSlugs.push(slug)
      added++
    } catch (err) {
      console.error(`  ✗ ${prefix} — ${err instanceof Error ? err.message : err}`)
      failed++
    }
  }

  if (!dryRun) {
    writeFileSync(IN_FILE, JSON.stringify(discovered, null, 2))
  }
  await pool.end()

  console.log(`\nDone. Added: ${added} | Skipped: ${skipped} | Failed: ${failed}`)

  // Ping IndexNow so Bing indexes new celebrity pages immediately
  if (!dryRun && newSlugs.length > 0) {
    const urls = newSlugs.map(s => `https://birthchartlibrary.com/celebrity-birth-charts/${s}`)
    try {
      const res = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: 'birthchartlibrary.com',
          key: '084ba9396fbc4e17a04d1de3b599047e',
          keyLocation: 'https://birthchartlibrary.com/084ba9396fbc4e17a04d1de3b599047e.txt',
          urlList: urls,
        }),
      })
      if (res.ok || res.status === 202) {
        console.log(`\nIndexNow: pinged ${urls.length} URLs to Bing (${res.status})`)
      } else {
        console.log(`\nIndexNow: ping returned ${res.status}`)
      }
    } catch (err) {
      console.log(`\nIndexNow: ping failed (${err instanceof Error ? err.message : err})`)
    }
  }

  if (!dryRun && added > 0) {
    console.log(`\nNext steps:`)
    console.log(`  1. npx tsx scripts/enrich-celebrities.ts   (add bios)`)
    console.log(`  2. npx tsx scripts/export-celebrity-names.ts  (refresh dedup list)`)
  }
}

main().catch(console.error)
