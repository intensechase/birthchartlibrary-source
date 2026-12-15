/**
 * Recompute chart_data for specific celebrities from their stored birth
 * date/time/coordinates. Unlike calculate-missing-charts.ts (which only fills
 * NULL charts), this overwrites — for charts that drifted from the stored
 * birth_time.
 *
 * Why it exists: the 2026-10-15 audit found 58 of 295 featured charts drawn
 * ~12 hours off their stored birth_time (e.g. Bob Dylan, stored 21:05, drawn
 * as 09:05 → Leo rising instead of his well-known Sagittarius). The stored
 * times match published sources; the charts were never recomputed after the
 * times were set or corrected.
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/recompute-charts.ts --slugs=bob-dylan,julia-roberts --dry-run
 *   node_modules/.bin/tsx scripts/recompute-charts.ts --slugs-file=path.txt
 *   ... --noon-if-missing   (also redraw untimed rows at local noon, e.g. after
 *                            blanking an unsourced birth_time)
 *   ... --tz=Etc/GMT+6      (override the zone for every slug in the run. tz-lookup
 *                            maps all of the Midwest to America/Chicago, whose
 *                            pre-1967 history is the city's own local DST — Omaha
 *                            in summer 1925 was on CST, not Chicago's CDT. Etc/GMT+6
 *                            means UTC-6.)
 *
 * Uses stored birth_lat/birth_lng (no geocoding); timezone from tz-lookup on
 * those coordinates, same as calculate-missing-charts.ts.
 */
import { readFileSync, existsSync } from 'fs'
if (existsSync('.env.local')) {
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/)
    if (m) process.env[m[1].trim()] = m[2].trim()
  }
}
import pg from 'pg'
import tzlookup from 'tz-lookup'
import { fromZonedTime } from 'date-fns-tz'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

type Row = {
  id: string; slug: string; birth_date: Date | string; birth_time: string | null
  birth_lat: string | number | null; birth_lng: string | number | null
  chart_data: { ascendantSign?: string; planets?: { planet: string; sign: string; house: number }[] } | null
}

const pick = (c: Row['chart_data'], planet: string) => c?.planets?.find(p => p.planet === planet)

async function main() {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const noonIfMissing = args.includes('--noon-if-missing')
  const tzOverride = args.find(a => a.startsWith('--tz='))?.split('=')[1]
  const slugsArg = args.find(a => a.startsWith('--slugs='))?.split('=')[1]
  const fileArg = args.find(a => a.startsWith('--slugs-file='))?.split('=')[1]
  const slugs = slugsArg ? slugsArg.split(',') : fileArg ? readFileSync(fileArg, 'utf8').split(/\s+/) : []
  const wanted = slugs.map(s => s.trim()).filter(Boolean)
  if (!wanted.length) { console.error('pass --slugs=a,b or --slugs-file=path'); process.exit(1) }

  const { calculateBirthChart, toJulianDay } = await import('../lib/swisseph/calculate')
  const { rows } = await pool.query<Row>(
    `SELECT id, slug, birth_date, birth_time, birth_lat, birth_lng, chart_data
       FROM celebrities WHERE slug = ANY($1::text[])`, [wanted])

  let changed = 0
  for (const row of rows) {
    const lat = Number(row.birth_lat), lng = Number(row.birth_lng)
    if ((!row.birth_time && !noonIfMissing) || !isFinite(lat) || !isFinite(lng)) {
      console.log(`${row.slug} — skip (no birth time or coordinates)`); continue
    }
    // Untimed charts use local noon, same convention as calculate-missing-charts.ts
    const birthTime = row.birth_time ?? '12:00'
    const tz = tzOverride ?? tzlookup(lat, lng)
    const dateStr = row.birth_date instanceof Date
      ? row.birth_date.toISOString().split('T')[0]
      : String(row.birth_date).split('T')[0]
    const [hh, mm] = birthTime.split(':').map(Number)
    const t = fromZonedTime(`${dateStr}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00`, tz)
    const jd = await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60)
    const chart = await calculateBirthChart(jd, lat, lng) as unknown as Row['chart_data'] & { ascendantSign: string }

    const old = row.chart_data
    const fmt = (c: Row['chart_data']) =>
      `ASC ${c?.ascendantSign ?? '?'} | Sun H${pick(c, 'SUN')?.house ?? '?'} | Moon ${pick(c, 'MOON')?.sign ?? '?'}`
    // Any planet sign/house change counts, plus an Ascendant shift over 0.1°. Checking
    // only Asc sign / Sun house / Moon sign missed Robin Williams (2026-11-19):
    // CDT→CST moved the Asc 12° and seven houses but kept Scorpio rising.
    const oldAsc = (old as { ascendant?: number } | null)?.ascendant
    const newAsc = (chart as unknown as { ascendant?: number }).ascendant
    const differs = old?.ascendantSign !== chart.ascendantSign
      || (typeof oldAsc === 'number' && typeof newAsc === 'number' && Math.abs(oldAsc - newAsc) > 0.1)
      || (chart.planets ?? []).some(p => { const o = pick(old, p.planet); return !o || o.sign !== p.sign || o.house !== p.house })
    console.log(`${row.slug.padEnd(28)} ${row.birth_time ?? 'noon '} ${tz.padEnd(22)} old: ${fmt(old).padEnd(38)} new: ${fmt(chart)}${differs ? '  *' : ''}`)
    if (!differs) continue
    changed++
    if (dryRun) continue

    // No birth time: only a sign that held from local midnight to midnight is stored.
    let sun = pick(chart, 'SUN')?.sign ?? null, moon = pick(chart, 'MOON')?.sign ?? null
    if (!row.birth_time) {
      const { daySpans, signAllDay } = await import('../lib/day-span')
      const spans = await daySpans(dateStr, lat, lng)
      sun = signAllDay(spans.SUN); moon = signAllDay(spans.MOON)
    }
    await pool.query(
      `UPDATE celebrities SET chart_data = $1::jsonb, timezone = $2, sun_sign = $3, moon_sign = $4, rising_sign = $5
        WHERE id = $6`,
      [JSON.stringify(chart), tz, sun, moon, row.birth_time ? chart.ascendantSign : null, row.id])
  }
  const missing = wanted.filter(s => !rows.some(r => r.slug === s))
  if (missing.length) console.log('not found:', missing.join(', '))
  console.log(`\n${changed} chart(s) ${dryRun ? 'would change' : 'updated'} of ${rows.length}`)
  await pool.end()
}

main().catch(e => { console.error(e); process.exit(1) })
