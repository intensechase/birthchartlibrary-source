// SERVER ONLY. Which charts are opened, which searches found nobody, and where visits came from (owner 12/30): daily totals
// with no link to a person, kept 90 days (/privacy says so). Table: migration 0028.
import { query } from '@/lib/db'
import { QUALITY_BIO_SQL } from '@/lib/celebrities'

export type NameKind = 'chart' | 'miss' | 'from'
export const KEEP_DAYS = 90
const MAX_NAMES = 2000 // different names a day for each kind, so nobody can fill the table
const TODAY = `(now() AT TIME ZONE 'America/Boise')::date`

/** What may be kept, or null. The text comes from a browser, so it is never trusted. */
export function cleanName(kind: NameKind, raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 200) return null
  const s = raw.normalize('NFC').toLowerCase().replace(/[\p{C}\s]+/gu, ' ').trim()
  if (kind === 'chart') return /^[a-z0-9-]{1,120}$/.test(s) ? s : null
  if (kind === 'from') {
    const host = s.replace(/^www\./, '')
    return host.length <= 60 && /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/.test(host) && !/^[\d.]+$/.test(host) && !/(^|\.)birthchartlibrary\.com$/.test(host) ? host : null
  }
  // A name, not an email address, a link, a phone number, or a birth date.
  // Two characters is a whole name in Chinese, Japanese, or Korean (the first request we ever got was 乔丹).
  return s.length >= (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u.test(s) ? 2 : 3) && s.length <= 50 && !/[@/\\<>]|\d{3}|www\.|\.com/.test(s) && /\p{L}/u.test(s) ? s : null
}

/** Never fails the request it is counting. */
export async function countName(kind: NameKind, raw: unknown): Promise<void> {
  const name = cleanName(kind, raw)
  if (!name || process.env.NODE_ENV === 'development') return
  try {
    await query(
      `INSERT INTO daily_names (day, kind, name, n)
       SELECT ${TODAY}, $1, $2, 1
        WHERE EXISTS (SELECT 1 FROM daily_names WHERE day = ${TODAY} AND kind = $1 AND name = $2)
           OR (SELECT count(*) FROM daily_names WHERE day = ${TODAY} AND kind = $1) < ${MAX_NAMES}
       ON CONFLICT (day, kind, name) DO UPDATE SET n = daily_names.n + 1`, [kind, name])
  } catch (e) { console.error('daily names', e instanceof Error ? e.message : e) }
}

export const forgetOldNames = () => query(`DELETE FROM daily_names WHERE day < ${TODAY} - ${KEEP_DAYS}`)

export interface NameLists {
  charts: { slug: string; name: string; n: number }[]   // library charts: whose profile to write next
  profiles: { slug: string; name: string; n: number }[]
  misses: { name: string; n: number }[]
  from: { name: string; n: number }[]
}
/** The top names of the last `days` days. Null when the table can't be read, so the page still opens. */
export async function topNames(days: number, limit = 10): Promise<NameLists | null> {
  const plain = (kind: NameKind) => query<{ name: string; n: number }>(
    `SELECT name, sum(n)::int AS n FROM daily_names WHERE kind = $1 AND day > ${TODAY} - $2::int GROUP BY name ORDER BY 2 DESC, 1 LIMIT $3`, [kind, days, limit])
  try {
    const [opened, misses, from] = await Promise.all([
      query<{ slug: string; name: string; n: number; profile: boolean }>(
        `WITH t AS (SELECT name AS slug, sum(n)::int AS n FROM daily_names WHERE kind = 'chart' AND day > ${TODAY} - $1::int GROUP BY name),
              p AS (SELECT slug, name FROM celebrities WHERE ${QUALITY_BIO_SQL}),
              r AS (SELECT t.slug, coalesce(p.name, l.name) AS name, t.n, p.slug IS NOT NULL AS profile
                      FROM t LEFT JOIN p ON p.slug = t.slug LEFT JOIN library_charts l ON l.slug = t.slug AND NOT l.held)
         SELECT slug, name, n, profile FROM (SELECT *, row_number() OVER (PARTITION BY profile ORDER BY n DESC, name) AS place FROM r WHERE name IS NOT NULL) x
          WHERE place <= $2 ORDER BY n DESC, name`, [days, limit]),
      plain('miss'), plain('from'),
    ])
    const pick = (profile: boolean) => opened.filter(o => o.profile === profile).map(({ slug, name, n }) => ({ slug, name, n }))
    return { charts: pick(false), profiles: pick(true), misses, from }
  } catch (e) { console.error('daily names not read', e instanceof Error ? e.message : e); return null }
}
