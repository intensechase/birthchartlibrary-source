import fs from 'fs'
import path from 'path'
import { query } from '@/lib/db'
import { coupleNameToSlug } from '@/lib/couple-slugs'
import { MERGED_CELEB_SLUGS, QUALITY_BIO_SQL } from '@/lib/celebrities'

// data/celebrity-couples.csv holds names, status and notes. Signs are never typed
// there: on 2026-11-23, 36 of them disagreed with the charts. They come from each
// person's stored chart, so the list can't drift from the profile page.
// Server only (fs): call from getStaticProps.

export interface CoupleRow {
  name1: string; slug1: string; sign1: string | null
  name2: string; slug2: string; sign2: string | null
  status: string; notes: string
}

// The Sun's sign, or null when it can't be known. An untimed chart is cast for noon,
// and the Sun moves about half a degree either side of that, so a Sun that close to
// a sign's edge could be in either sign.
export function knownSunSign(sign: string | null, degree: number | null, timed: boolean): string | null {
  if (!sign || degree === null) return null
  if (!timed && (degree < 0.55 || degree > 29.45)) return null
  return sign
}

async function sunSigns(slugs: string[]): Promise<Map<string, string | null>> {
  const rows = await query<{ slug: string; sign: string | null; deg: number | null; timed: boolean }>(
    `SELECT slug, s->>'sign' AS sign, (s->>'signDegree')::float AS deg, birth_time IS NOT NULL AS timed
     FROM (SELECT slug, birth_time, (CASE WHEN jsonb_typeof(chart_data) = 'string' THEN (chart_data #>> '{}')::jsonb ELSE chart_data END) AS c
           FROM celebrities WHERE slug = ANY($1) AND (${QUALITY_BIO_SQL} OR (slug = ANY($2) AND chart_data IS NOT NULL))) q,
          LATERAL jsonb_array_elements(c->'planets') s
     WHERE s->>'planet' = 'SUN'`, [slugs, [...MERGED_CELEB_SLUGS]])
  return new Map(rows.map(r => [r.slug, knownSunSign(r.sign, r.deg, r.timed)]))
}

let cache: { at: number; rows: CoupleRow[] } | null = null

export async function getCouples(): Promise<CoupleRow[]> {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000) return cache.rows
  const lines = fs.readFileSync(path.join(process.cwd(), 'data', 'celebrity-couples.csv'), 'utf-8').trim().split(/\r?\n/).slice(1)
  const parsed = lines.map(line => {
    const [name1 = '', name2 = '', status = '', ...rest] = line.split(',').map(s => s.trim())
    return { name1, slug1: coupleNameToSlug(name1), name2, slug2: coupleNameToSlug(name2), status, notes: rest.join(', ') }
  }).filter(c => c.name1 && c.name2)
  const signs = await sunSigns(Array.from(new Set(parsed.flatMap(c => [c.slug1, c.slug2]))))
  const rows = parsed.map(c => ({ ...c, sign1: signs.get(c.slug1) ?? null, sign2: signs.get(c.slug2) ?? null }))
  cache = { at: Date.now(), rows }
  return rows
}
