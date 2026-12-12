import type { NextApiRequest, NextApiResponse } from 'next'
import { getUser } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  // Per-person answer: never cached by Cloudflare or the browser (the home page itself is cached for
  // everyone; it fills in "Your chart" from this after load, game plan 2b).
  res.setHeader('Cache-Control', 'private, no-store')
  const user = await getUser({ req, res })
  if (!user) return res.status(200).json({ id: null }) // signed out: nothing to show (not an error)

  const chart = await queryOne<{ id: string; sun: string | null; moon: string | null; rising: string | null }>(
    `SELECT id,
            (SELECT p->>'sign' FROM jsonb_array_elements(chart_data->'planets') p WHERE p->>'planet' = 'SUN' LIMIT 1) AS sun,
            (SELECT p->>'sign' FROM jsonb_array_elements(chart_data->'planets') p WHERE p->>'planet' = 'MOON' LIMIT 1) AS moon,
            CASE WHEN birth_time IS NOT NULL OR birth_time_enc IS NOT NULL THEN chart_data->>'ascendantSign' END AS rising
       FROM birth_charts WHERE user_id = $1 AND is_primary = true LIMIT 1`,
    [user.id]
  )

  return res.status(200).json(chart ? { id: chart.id, sun: chart.sun, moon: chart.moon, rising: chart.rising } : { id: null })
})
