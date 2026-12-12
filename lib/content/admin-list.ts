// Query for the admin reading-text list (phase 2 step 7C, 12/11): pages/admin/interpretations/index.tsx.
// Types and counts come from the database; filter options are the values that exist for the chosen type; the search
// looks in every text column (ILIKE, with % and _ escaped).
import { query } from '@/lib/db'
import { usedOn } from '@/lib/content/write'

export const PER_PAGE = 50
const TEXT_SQL = `concat_ws(' ', title, description, you_text, hook)`

export interface ListRow {
  id: string; type: string; planet: string | null; sign: string | null; house: number | null
  aspect_planet: string | null; aspect_type: string | null; pair_sign: string | null; field: string | null
  title: string | null; description: string | null; you_text: string | null; hook: string | null
}
export interface Filters { type: string; planet: string; sign: string; house: string; aspect: string; q: string }
export interface ListResult {
  perPage: number // sent in the props: the page must not import values from this server-only file
  rows: ListRow[]; total: number; page: number; f: Filters
  types: { type: string; n: number; nowhere: boolean }[]
  options: { planet: string[]; sign: string[]; house: number[]; aspect: string[] }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 100) : '')
// The site's order, not the alphabet: Sun to Chiron, Aries to Pisces (anything else after, alphabetically).
const PLANET_ORDER = ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO', 'NORTH_NODE', 'CHIRON', 'ASC', 'MC']
const pos = (col: string, order: string[]) => `coalesce(array_position(ARRAY[${order.map(v => `'${v}'`).join(',')}]::text[], ${col}), 99)`
const byOrder = (order: string[]) => (a: string, b: string) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99) || a.localeCompare(b)
const SIGN_ORDER = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']

/** The admin list: rows for the filters in `qy` (the page's query string), plus type counts and filter options. */
export async function listTexts(qy: Record<string, unknown>): Promise<ListResult> {
  const f: Filters = { type: str(qy.type) || 'planet_sign', planet: str(qy.planet), sign: str(qy.sign), house: str(qy.house), aspect: str(qy.aspect), q: str(qy.q) }
  const page = Math.max(1, parseInt(str(qy.page)) || 1)

  // WHERE for the type alone (drop-down options) and for every filter (the list).
  const typeWhere: string[] = [], typeVals: unknown[] = []
  if (f.type !== 'all') { typeVals.push(f.type); typeWhere.push(`type = $${typeVals.length}`) }
  const where = [...typeWhere], vals = [...typeVals]
  const add = (sql: string, v: unknown) => { vals.push(v); where.push(sql.replace('?', `$${vals.length}`)) }
  if (f.planet) add('planet = ?', f.planet)
  if (f.sign) add('sign = ?', f.sign)
  if (/^\d{1,2}$/.test(f.house)) add('house = ?', Number(f.house))
  if (f.aspect) add('aspect_type = ?', f.aspect)
  if (f.q) add(`${TEXT_SQL} ILIKE ?`, `%${f.q.replace(/[\\%_]/g, c => '\\' + c)}%`)
  const W = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const TW = typeWhere.length ? `WHERE ${typeWhere.join(' AND ')}` : ''

  const [rows, count, types, opts] = await Promise.all([
    query<ListRow>(
      `SELECT id, type, planet, sign, house, aspect_planet, aspect_type, pair_sign, field, title, description, you_text, hook
         FROM interpretations ${W}
        ORDER BY type, ${pos('planet', PLANET_ORDER)}, planet NULLS FIRST, ${pos('sign', SIGN_ORDER)}, sign NULLS FIRST, house NULLS FIRST,
                 ${pos('aspect_planet', PLANET_ORDER)}, aspect_planet NULLS FIRST, aspect_type NULLS FIRST, field NULLS FIRST
        LIMIT ${PER_PAGE} OFFSET ${(page - 1) * PER_PAGE}`, vals),
    query<{ n: number }>(`SELECT count(*)::int AS n FROM interpretations ${W}`, vals),
    query<{ type: string; n: number }>(`SELECT type, count(*)::int AS n FROM interpretations GROUP BY type ORDER BY type`),
    query<{ planet: string[] | null; sign: string[] | null; house: number[] | null; aspect: string[] | null }>(
      `SELECT array_agg(DISTINCT planet) FILTER (WHERE planet IS NOT NULL) AS planet,
              array_agg(DISTINCT sign) FILTER (WHERE sign IS NOT NULL) AS sign,
              array_agg(DISTINCT house ORDER BY house) FILTER (WHERE house IS NOT NULL) AS house,
              array_agg(DISTINCT aspect_type) FILTER (WHERE aspect_type IS NOT NULL) AS aspect
         FROM interpretations ${TW}`, typeVals),
  ])
  const o = opts[0]
  return {
    perPage: PER_PAGE,
    rows, total: count[0]?.n ?? 0, page, f,
    types: types.map(t => ({ ...t, nowhere: /^Not shown/.test(usedOn({ type: t.type, planet: null, sign: null, house: null }).elsewhere[0] ?? '') })),
    options: {
      planet: (o?.planet ?? []).sort(byOrder(PLANET_ORDER)),
      sign: (o?.sign ?? []).sort(byOrder(SIGN_ORDER)),
      house: o?.house ?? [],
      aspect: o?.aspect ?? [],
    },
  }
}
