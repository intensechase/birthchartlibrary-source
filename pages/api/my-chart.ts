import type { NextApiRequest, NextApiResponse } from 'next'
import { getUser } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { saturnHouses } from '@/lib/saturn-return'

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  // Per-person answer: never cached by Cloudflare or the browser (the home page itself is cached for
  // everyone; it fills in "Your chart" from this after load, game plan 2b).
  res.setHeader('Cache-Control', 'private, no-store')
  const user = await getUser({ req, res })
  if (!user) return res.status(200).json({ id: null }) // signed out: nothing to show (not an error)

  const chart = await queryOne<{ id: string; sun: string | null; moon: string | null; rising: string | null; born: string; timed: boolean; saturn: number | null; asc: number | null; house: number | null }>(
    `SELECT id,
            (SELECT p->>'sign' FROM jsonb_array_elements(chart_data->'planets') p WHERE p->>'planet' = 'SUN' LIMIT 1) AS sun,
            (SELECT p->>'sign' FROM jsonb_array_elements(chart_data->'planets') p WHERE p->>'planet' = 'MOON' LIMIT 1) AS moon,
            CASE WHEN birth_time_enc IS NOT NULL THEN chart_data->>'ascendantSign' END AS rising,
            birth_date::text AS born,
            birth_time_enc IS NOT NULL AS timed,
            (SELECT (p->>'longitude')::float8 FROM jsonb_array_elements(chart_data->'planets') p WHERE p->>'planet' = 'SATURN' LIMIT 1) AS saturn,
            CASE WHEN birth_time_enc IS NOT NULL THEN (chart_data->>'ascendant')::float8 END AS asc,
            CASE WHEN birth_time_enc IS NOT NULL THEN (SELECT (p->>'house')::int FROM jsonb_array_elements(chart_data->'planets') p WHERE p->>'planet' = 'SATURN' LIMIT 1) END AS house
       FROM birth_charts WHERE user_id = $1 AND is_primary = true LIMIT 1`,
    [user.id]
  )

  return res.status(200).json(chart ? { id: chart.id, sun: chart.sun, moon: chart.moon, rising: chart.rising, timed: chart.timed,
    // For the Saturn return calculator (12/22): their own date, and Saturn's house in both systems when the time is known.
    born: chart.born.slice(0, 10), saturn: saturnHouses(chart.saturn, chart.asc, chart.house) } : { id: null })
})
