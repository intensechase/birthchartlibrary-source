// SERVER ONLY. Charts without a written profile (owner 12/30/2026): the library_charts table (migration 0027), shown at
// /celebrity-birth-charts/<slug>, the address a written profile would have; middleware.ts hands it to pages/.../chart/[slug].tsx. Never indexed, never in a sitemap, never linked from another page except our
// own search. A person shows only when their batch is at or below library_settings.open_batch (0 = nobody).
import { Pool } from 'pg'
import { query } from '@/lib/db'
import { calculateBirthChart, moonSignAt } from '@/lib/swisseph/calculate'
import { getBirthTimeSource } from '@/lib/birth-time-source'
import type { CelebView } from '@/lib/redesign/celeb-view'
import { LIBRARY_PATH, type SearchHit } from '@/lib/search-hit'

export interface LibraryPerson {
  adb_id: string; slug: string; name: string; rating: string; jd_ut: number; birth_date: string; calendar: string
  birth_time: string; place: string; lat: number; lng: number; link: string; collector: string | null
  daily_limit: number
}

// On the owner's PC the table lives in a local test database, not the live one. Ignored in production.
const local = process.env.NODE_ENV !== 'production' && process.env.LIBRARY_DATABASE_URL
  ? new Pool({ connectionString: process.env.LIBRARY_DATABASE_URL, max: 1, idleTimeoutMillis: 1000 }) : null // the test database hangs up at 5 seconds
async function q<T>(text: string, params: unknown[]): Promise<T[]> {
  return local ? (await local.query(text, params)).rows as T[] : query<T>(text, params)
}

const OPEN = 'batch <= (SELECT open_batch FROM library_settings)' // a null batch is never open

/** Is any batch open? */
export async function libraryOpen(): Promise<boolean> {
  const [s] = await q<{ open_batch: number }>('SELECT open_batch FROM library_settings', [])
  return !!s && s.open_batch > 0
}

/** How many charts are open now, for /method. 0 when none are, or when the table can't be read (it may not exist yet during a build). */
export async function openLibraryCharts(): Promise<number> {
  try {
    const [r] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM library_charts WHERE ${OPEN}`, [])
    return r?.n ?? 0
  } catch (err) { console.error('[library] open charts not counted', err); return 0 }
}

/** The open charts by birth time rating, for /method: its table and its wording follow whatever is open. Zeros when the table can't be read. */
export async function openLibraryRatings(): Promise<{ AA: number; A: number; B: number }> {
  try {
    const rows = await q<{ rating: string; n: number }>(`SELECT rating, count(*)::int AS n FROM library_charts WHERE ${OPEN} GROUP BY rating`, [])
    const of = (r: string) => rows.find(x => x.rating === r)?.n ?? 0
    return { AA: of('AA'), A: of('A'), B: of('B') }
  } catch (err) { console.error('[library] ratings not counted', err); return { AA: 0, A: 0, B: 0 } }
}

/** For /admin/stats. Null when the table can't be read. */
export async function libraryStatus(): Promise<{ open: number; waiting: number; held: number; dailyLimit: number } | null> {
  try {
    const [r] = await q<{ open: number; waiting: number; held: number; dailyLimit: number }>(
      `SELECT count(*) FILTER (WHERE ${OPEN})::int AS open, count(*) FILTER (WHERE held)::int AS held,
              count(*) FILTER (WHERE NOT held AND (batch IS NULL OR NOT (${OPEN})))::int AS waiting,
              (SELECT daily_limit FROM library_settings) AS "dailyLimit" FROM library_charts`, [])
    return r ?? null
  } catch (err) { console.error('[library] status not read', err); return null }
}

export async function getLibraryPerson(slug: string): Promise<LibraryPerson | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null
  const [p] = await q<LibraryPerson>(
    `SELECT adb_id, slug, name, rating, jd_ut, birth_date, calendar, birth_time, place, lat, lng, link, collector,
            (SELECT daily_limit FROM library_settings) AS daily_limit
       FROM library_charts WHERE slug = $1 AND ${OPEN}`, [slug])
  return p ?? null
}

// Search (the one door in). A few people at a time, never a list. ------------------------------------------------------

/** How names are compared: lowercase, no accents, no punctuation. The loader fills search_name the same way. */
export const searchKey = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/ß/g, 'ss').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe').replace(/[đĐðÐ]/g, 'd')
  .toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

type Row = { slug: string; name: string; birth_date: string; place: string; link: string; rating: string }
const COLS = 'slug, name, birth_date, place, link, rating'
const toHit = (r: Row): SearchHit => ({ name: r.name, slug: r.slug, href: LIBRARY_PATH + r.slug, born: r.birth_date, place: r.place, rating: r.rating, sun_sign: null, moon_sign: null, adb: r.link })

/** Every typed word somewhere in the name, in any order. Names that start with the typed text come first. */
export async function searchLibraryNames(text: string, limit: number): Promise<SearchHit[]> {
  const key = searchKey(text)
  if (key.length < 2) return []
  return (await q<Row>(
    `SELECT ${COLS} FROM library_charts WHERE ${OPEN} AND search_name LIKE ALL($1::text[])
      ORDER BY search_name LIKE $2 || '%' DESC, ' ' || search_name LIKE '% ' || $2 || '%' DESC, length(search_name), search_name, birth_date
      LIMIT $3`, [key.split(' ').map(w => `%${w}%`), key, limit])).map(toHit)
}

/** Misspelled names (pg_trgm), for when nothing contains the typed words. */
export async function searchLibraryTypos(text: string, limit: number): Promise<SearchHit[]> {
  const key = searchKey(text)
  if (key.length < 4) return []
  return (await q<Row>(
    `SELECT ${COLS} FROM library_charts WHERE ${OPEN} AND word_similarity($1, search_name) >= 0.5
      ORDER BY word_similarity($1, search_name) DESC, similarity($1, search_name) DESC, search_name LIMIT $2`, [key, limit])).map(toHit)
}

/** monthDay is MM-DD, in whichever calendar the record uses. */
export async function searchLibraryBirthday(monthDay: string, year: number | null, limit: number): Promise<SearchHit[]> {
  return (await q<Row>(
    `SELECT ${COLS} FROM library_charts WHERE ${OPEN} AND substr(birth_date, 6) = $1 AND ($2::text IS NULL OR substr(birth_date, 1, 4) = $2)
      ORDER BY position NULLS LAST, name LIMIT $3`, [monthDay, year === null ? null : String(year).padStart(4, '0'), limit])).map(toHit)
}

// The birthday pages: best known first, a few at a time, by decade. Everyone before 1900 shares one button ('old').
const DECADE = "CASE WHEN birth_date < '1900' THEN 'old' ELSE substr(birth_date, 1, 3) || '0' END"

export async function libraryBirthdayPage(monthDay: string, decade: string | null, moon: string | null, skip: number, limit: number): Promise<SearchHit[]> {
  const rows = await q<Row & { jd_ut: number }>(
    `SELECT ${COLS}, jd_ut FROM library_charts WHERE ${OPEN} AND substr(birth_date, 6) = $1 AND ($2::text IS NULL OR ${DECADE} = $2)
      ORDER BY position NULLS LAST, name, adb_id LIMIT $3 OFFSET $4`, [monthDay, decade, moon ? 1000 : limit, moon ? 0 : skip])
  // The Moon isn't stored, so a Moon sign is found by working out everyone born that day (about 130 people, no houses).
  const hits = await Promise.all(rows.map(async r => ({ ...toHit(r), moon_sign: await moonSignAt(r.jd_ut) })))
  return moon ? hits.filter(h => h.moon_sign === moon).slice(skip, skip + limit) : hits
}

/** How many are open for a day, for the button. Null when the table can't be read: the button then says no number. */
export async function libraryBirthdayCount(monthDay: string): Promise<number | null> {
  try {
    const [r] = await q<{ n: number }>(`SELECT count(*)::int AS n FROM library_charts WHERE ${OPEN} AND substr(birth_date, 6) = $1`, [monthDay])
    return r?.n ?? null
  } catch (err) { console.error('[library] birthday not counted', err); return null }
}

/** Which decades have someone that day, newest first, 'old' last. */
export async function libraryBirthdayDecades(monthDay: string): Promise<string[]> {
  const rows = await q<{ d: string }>(`SELECT DISTINCT ${DECADE} AS d FROM library_charts WHERE ${OPEN} AND substr(birth_date, 6) = $1`, [monthDay])
  return rows.map(r => r.d).sort((a, b) => (a === 'old' ? 1 : b === 'old' ? -1 : Number(b) - Number(a)))
}

// The same page view a written profile gets. The file gives the birth moment in UTC, so no time zone is looked up here.
export async function buildLibraryView(p: LibraryPerson): Promise<CelebView> {
  const { buildCelebView } = await import('@/lib/redesign/celeb-view')
  return buildCelebView({
    name: p.name, slug: p.slug, birthDate: p.birth_date, birthTime: p.birth_time, birthCity: p.place, birthName: null,
    chart: await calculateBirthChart(p.jd_ut, p.lat, p.lng),
    tierSource: getBirthTimeSource(p.birth_time, { rodden_rating: p.rating, adb_url: p.link, adb_collector: p.collector }),
    frontPageSkip: false, lat: p.lat, lng: p.lng,
    // The file is often late with deaths, so no card about the current year on any of these charts.
    died: true,
  })
}
