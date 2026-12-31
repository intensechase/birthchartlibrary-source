import type { NextApiRequest, NextApiResponse } from 'next'
import { query } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { searchKey, searchLibraryNames, searchLibraryTypos } from '@/lib/library-charts'
import { visitorMaySearch } from '@/lib/library-limits'
import { closeness } from '@/lib/closeness'
import type { SearchHit } from '@/lib/search-hit'
import { ADB_URL_SQL, QUALITY_BIO_SQL, RISING_SIGN_SQL } from '@/lib/celebrities'

// Lowercase and strip common accents, in SQL (unaccent isn't installed; pg_trgm is).
const FOLD = (x: string) => `translate(lower(${x}), 'áàâäãåéèêëíìîïóòôöõúùûüñçýÿ', 'aaaaaaeeeeiiiiooooouuuuncyy')`
// The reader's text is a bound parameter; escape LIKE wildcards in it so % and _ match themselves.
const LIKE_SAFE = (x: string) => `replace(replace(replace(${x}, '\\', '\\\\'), '%', '\\%'), '_', '\\_')`

const LIMIT = 8
const warn = (err: unknown): SearchHit[] => { console.error('[library] name search failed', err); return [] }

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const q = req.query.q as string
  if (!q || q.length < 2 || q.length > 100) return res.status(200).json([])
  // The box asks at nearly every pause in typing: a slow typist looking up three names can pass 30 a minute, so 60. The empty list keeps the box calm.
  if (!await rateLimit(`celeb-search:${getClientIp(req)}`, 60, 60 * 1000)) return res.status(429).json([])
  // Forgiving match (design review #27, 12/10): accents folded ("beyonce" finds Beyoncé), and pg_trgm
  // word similarity catches one-letter typos ("tom hanx", "einstien"). Names that contain the words come first.
  const results = await query<SearchHit>(
    `SELECT name, slug, image_url, sun_sign, moon_sign, ${RISING_SIGN_SQL}, ${ADB_URL_SQL} FROM celebrities
     WHERE ${QUALITY_BIO_SQL} AND (${FOLD('name')} LIKE '%' || ${LIKE_SAFE(FOLD('$1'))} || '%' ESCAPE '\\' OR (length($1) >= 4 AND word_similarity(${FOLD('$1')}, ${FOLD('name')}) >= 0.5))
     ORDER BY (${FOLD('name')} LIKE '%' || ${LIKE_SAFE(FOLD('$1'))} || '%' ESCAPE '\\') DESC,
       word_similarity(${FOLD('$1')}, ${FOLD('name')}) DESC, similarity(${FOLD('$1')}, ${FOLD('name')}) DESC
     LIMIT ${LIMIT}`,
    [q.trim()]
  )
  // ?library=1: also the charts without a written profile. The compare calculator doesn't send it, as it can't use them yet.
  if (req.query.library !== '1' || !await visitorMaySearch(getClientIp(req))) return res.status(200).json(results)
  const key = searchKey(q), exact = (h: SearchHit) => key !== '' && searchKey(h.name).includes(key)
  const profiles = results.filter(exact), close = results.filter(h => !exact(h))
  // If this part fails, the written profiles still come back.
  const charts = await searchLibraryNames(q, LIMIT).catch(warn)
  const typos = profiles.length || charts.length ? [] : await searchLibraryTypos(q, LIMIT).catch(warn)
  // An exact name first, wherever it is; close spellings after, the closest on every typed word first ("stephen forrest" is
  // Steven Forrest before Stephen Curry). Equal ones keep their order: written profiles first.
  const near = [...close, ...typos].map(h => ({ h, c: closeness(key, searchKey(h.name)) })).sort((a, b) => b.c - a.c).map(x => x.h)
  return res.status(200).json([...profiles, ...charts, ...near].slice(0, LIMIT))
})
