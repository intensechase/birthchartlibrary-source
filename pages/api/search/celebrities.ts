import type { NextApiRequest, NextApiResponse } from 'next'
import { query } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { ADB_URL_SQL, QUALITY_BIO_SQL, RISING_SIGN_SQL } from '@/lib/celebrities'

// Lowercase and strip common accents, in SQL (unaccent isn't installed; pg_trgm is).
const FOLD = (x: string) => `translate(lower(${x}), 'áàâäãåéèêëíìîïóòôöõúùûüñçýÿ', 'aaaaaaeeeeiiiiooooouuuuncyy')`
// The reader's text is a bound parameter; escape LIKE wildcards in it so % and _ match themselves.
const LIKE_SAFE = (x: string) => `replace(replace(replace(${x}, '\\', '\\\\'), '%', '\\%'), '_', '\\_')`

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const q = req.query.q as string
  if (!q || q.length < 2 || q.length > 100) return res.status(200).json([])
  // Forgiving match (design review #27, 12/10): accents folded ("beyonce" finds Beyoncé), and pg_trgm
  // word similarity catches one-letter typos ("tom hanx", "einstien"). Names that contain the words come first.
  const results = await query(
    `SELECT name, slug, image_url, sun_sign, moon_sign, ${RISING_SIGN_SQL}, ${ADB_URL_SQL} FROM celebrities
     WHERE ${QUALITY_BIO_SQL} AND (${FOLD('name')} LIKE '%' || ${LIKE_SAFE(FOLD('$1'))} || '%' ESCAPE '\\' OR (length($1) >= 4 AND word_similarity(${FOLD('$1')}, ${FOLD('name')}) >= 0.5))
     ORDER BY (${FOLD('name')} LIKE '%' || ${LIKE_SAFE(FOLD('$1'))} || '%' ESCAPE '\\') DESC,
       word_similarity(${FOLD('$1')}, ${FOLD('name')}) DESC, similarity(${FOLD('$1')}, ${FOLD('name')}) DESC
     LIMIT 8`,
    [q.trim()]
  )
  return res.status(200).json(results)
})
