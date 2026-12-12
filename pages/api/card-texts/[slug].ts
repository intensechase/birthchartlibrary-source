import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { queryOne, parseJsonb } from '@/lib/db'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import { isServedCelebrity } from '@/lib/celebrities'
import { buildCelebPageViews, type CelebForViews } from '@/lib/redesign/celeb-page-views'
import { takeExtras, type PageExtras } from '@/lib/redesign/card-texts'
import { versionOf } from '@/lib/redesign/card-texts-version'

// A celebrity page's card bodies + Whole Sign layer (game plan 3b, 12/11; lib/redesign/card-texts.ts). The page asks for these the first
// time a reader is about to open a card. Same people and same build recipe as the page (lib/redesign/celeb-page-views.ts).
// ?v= is the page's hash of its texts (lib/redesign/card-texts-version.ts), so a rebuilt page never reuses an older
// browser copy, and a v that differs from the remembered answer's means the texts changed: rebuild, at most once a
// minute per person (a made-up v can't force more). Cloudflare does not cache /api/*, so answers stay in memory here
// (~120 KB each, at most MAX of them).
const MAX = 200
const TTL = 6 * 60 * 60 * 1000
const REBUILD_GAP = 60 * 1000
const memo = new Map<string, { at: number; v: string; texts: PageExtras }>()

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const slug = String(req.query.slug ?? '')
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return res.status(404).json({ error: 'Not found' })

  const want = typeof req.query.v === 'string' ? req.query.v : ''
  const hit = memo.get(slug)
  const age = hit ? Date.now() - hit.at : Infinity
  let texts = hit && age < TTL && (!want || want === hit.v || age < REBUILD_GAP) ? hit.texts : null
  if (!texts) {
    const celeb = await queryOne<CelebForViews & { chart_data: unknown; bio_source: string | null }>(
      `SELECT name, slug, birth_date, birth_time, birth_city, birth_name, birth_lat, birth_lng, metadata, chart_data, bio_source
         FROM celebrities WHERE slug = $1`, [slug])
    const chart = celeb ? parseJsonb<BirthChartData | null>(celeb.chart_data) : null
    if (!celeb || !chart || !isServedCelebrity(celeb)) return res.status(404).json({ error: 'Not found' })
    const { view, births } = await buildCelebPageViews(celeb, chart)
    texts = { main: takeExtras(view), ...Object.fromEntries((births?.alts ?? []).map(a => [a.key, takeExtras(a.view)])) }
    if (memo.size >= MAX) memo.delete(memo.keys().next().value as string) // oldest first
    memo.delete(slug)
    memo.set(slug, { at: Date.now(), v: versionOf(texts), texts })
  }
  // The browser keeps it a day; ?v changes whenever the page's texts do.
  res.setHeader('Cache-Control', 'public, max-age=86400')
  return res.status(200).json(texts)
})
