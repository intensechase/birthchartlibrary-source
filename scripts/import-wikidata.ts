/**
 * Bulk celebrity import from Wikidata by occupation category.
 * Prioritizes living people, youngest first.
 *
 * Usage:
 *   npx tsx scripts/import-wikidata.ts --category politicians --limit 500
 *   npx tsx scripts/import-wikidata.ts --category athletes --limit 1000
 *   npx tsx scripts/import-wikidata.ts --category musicians --limit 1000
 *   npx tsx scripts/import-wikidata.ts --category actors --limit 1000
 *   npx tsx scripts/import-wikidata.ts --category directors --limit 500
 *   npx tsx scripts/import-wikidata.ts --category authors --limit 500
 *
 * Categories run in priority order if no --category is specified.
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

const WIKIDATA_SPARQL = 'https://query.wikidata.org/sparql'
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'BirthChartLibrary/1.0 (librarian@birthchartlibrary.com)'

// Wikidata occupation Q-codes
const CATEGORIES: Record<string, { qid: string; label: string }> = {
  politicians: { qid: 'Q82955',   label: 'Politician' },
  athletes:    { qid: 'Q2066131', label: 'Athlete' },
  musicians:   { qid: 'Q639669',  label: 'Musician' },
  actors:      { qid: 'Q33999',   label: 'Entertainer' },
  directors:   { qid: 'Q2526255', label: 'Entertainer' },
  authors:     { qid: 'Q36180',   label: 'Author' },
}

const PRIORITY_ORDER = ['politicians', 'athletes', 'musicians', 'actors', 'directors', 'authors']

function buildSparqlQuery(occupationQid: string, limit: number, countryQid?: string): string {
  const countryFilter = countryQid ? `?person wdt:P27 wd:${countryQid} .` : ''
  return `
    SELECT DISTINCT ?person ?personLabel ?birthDate ?birthPlaceLabel ?sitelinks WHERE {
      ?person wdt:P31 wd:Q5 ;
              wdt:P106 wd:${occupationQid} ;
              wdt:P569 ?birthDate ;
              wikibase:sitelinks ?sitelinks .
      ${countryFilter}
      OPTIONAL { ?person wdt:P570 ?deathDate . }
      OPTIONAL { ?person wdt:P19 ?birthPlace .
                 ?birthPlace rdfs:label ?birthPlaceLabel .
                 FILTER(LANG(?birthPlaceLabel) = "en") }
      FILTER(!BOUND(?deathDate))
      FILTER(?sitelinks > 10)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . }
    }
    ORDER BY DESC(?sitelinks)
    LIMIT ${limit}
  `
}

async function querySparql(sparql: string): Promise<{ person: { value: string }; personLabel: { value: string }; birthDate: { value: string }; birthPlaceLabel?: { value: string }; sitelinks?: { value: string } }[]> {
  const url = `${WIKIDATA_SPARQL}?query=${encodeURIComponent(sparql)}&format=json`
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'application/sparql-results+json' },
  })
  if (!res.ok) throw new Error(`SPARQL query failed: ${res.status}`)
  const data = await res.json()
  return data?.results?.bindings || []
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

function toSlug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

async function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}

async function importCategory(categoryKey: string, limit: number) {
  const cat = CATEGORIES[categoryKey]
  if (!cat) throw new Error(`Unknown category: ${categoryKey}`)

  console.log(`\n== Importing ${categoryKey} (occupation: ${cat.qid}, limit: ${limit}) ==\n`)

  const { calculateBirthChart, toJulianDay } = await import('../lib/swisseph/calculate')
  const { fromZonedTime } = await import('date-fns-tz')
  const tzlookup = (await import('tz-lookup')).default

  // Politicians: start with US only (Q30) to keep query fast
  const countryQid = categoryKey === 'politicians' ? 'Q30' : undefined
  const bindings = await querySparql(buildSparqlQuery(cat.qid, limit, countryQid))
  console.log(`Wikidata returned ${bindings.length} results\n`)

  let added = 0, skipped = 0, failed = 0

  for (const b of bindings) {
    const name = b.personLabel?.value
    const birthDateRaw = b.birthDate?.value
    const birthCity = b.birthPlaceLabel?.value || null

    if (!name || !birthDateRaw || !birthCity) { skipped++; continue }

    // Parse birth date: Wikidata returns ISO format like 1985-03-15T00:00:00Z
    const dateMatch = birthDateRaw.match(/(\d{4}-\d{2}-\d{2})/)
    if (!dateMatch) { skipped++; continue }
    const birthDate = dateMatch[1]

    const slug = toSlug(name)
    if (!slug) { skipped++; continue }

    // Check if already in DB
    const { rows } = await pool.query('SELECT id FROM celebrities WHERE slug = $1 OR name = $2', [slug, name])
    if (rows.length > 0) { skipped++; continue }

    // Geocode
    const coords = await geocodeCity(birthCity)
    if (!coords) {
      console.log(`  skipped (no coords): ${name} — ${birthCity}`)
      skipped++
      await sleep(300)
      continue
    }

    try {
      const tz = tzlookup(coords.lat, coords.lng)
      const utc = fromZonedTime(`${birthDate}T12:00:00`, tz)
      const jd = await toJulianDay(
        utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(),
        utc.getUTCHours() + utc.getUTCMinutes() / 60
      )
      const chart = await calculateBirthChart(jd, coords.lat, coords.lng)

      const sun = (chart.planets as any[]).find((p: any) => p.planet === 'SUN')
      const moon = (chart.planets as any[]).find((p: any) => p.planet === 'MOON')

      await pool.query(
        `INSERT INTO celebrities
           (name, slug, birth_date, birth_time, birth_city, birth_lat, birth_lng, timezone, chart_data, category, bio, sun_sign, moon_sign, rising_sign, source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (slug) DO NOTHING`,
        [
          name, slug, birthDate, null, birthCity,
          coords.lat, coords.lng, tz,
          JSON.stringify(chart), cat.label, null,
          sun?.sign || null, moon?.sign || null, chart.ascendantSign || null,
          'wikidata',
        ]
      )

      const sitelinks = b.sitelinks?.value || '?'
      console.log(`  ✓ ${name} (${birthDate}, ${birthCity}) [${sitelinks} wikis]`)
      added++
    } catch (err) {
      console.error(`  ✗ ${name}: ${err instanceof Error ? err.message : err}`)
      failed++
    }

    // Rate limit — be polite to Nominatim and Wikidata
    await sleep(500)
  }

  console.log(`\n${categoryKey}: ${added} added, ${skipped} skipped, ${failed} failed`)
  return { added, skipped, failed }
}

async function main() {
  const args = process.argv.slice(2)
  const categoryArg = args[args.indexOf('--category') + 1]
  const limitArg = args[args.indexOf('--limit') + 1]
  const limit = limitArg ? parseInt(limitArg) : 500

  const categories = categoryArg ? [categoryArg] : PRIORITY_ORDER

  let totalAdded = 0

  for (const cat of categories) {
    const { added } = await importCategory(cat, limit)
    totalAdded += added
    // Pause between categories to avoid rate limiting
    if (categories.length > 1) await sleep(2000)
  }

  console.log(`\nTotal added: ${totalAdded}`)
  await pool.end()
}

main().catch(err => {
  console.error(err)
  pool.end()
  process.exit(1)
})
