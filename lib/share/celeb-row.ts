// Looks up a celebrity for a share card: name, signs, and whether the page is served.
import { queryOne } from '@/lib/db'
import { QUALITY_BIO_SQL, RISING_SIGN_SQL } from '@/lib/celebrities'
import type { CelebRow } from './person-card'

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export async function celebRow(slug: string): Promise<CelebRow | null> {
  if (!SLUG_RE.test(slug)) return null
  return queryOne<CelebRow>(
    `SELECT name, sun_sign, moon_sign, ${RISING_SIGN_SQL}, ${QUALITY_BIO_SQL} AS served FROM celebrities WHERE slug = $1 LIMIT 1`,
    [slug],
  )
}
