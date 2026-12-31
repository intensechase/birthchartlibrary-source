import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { getUser } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { tally } from '@/lib/tally'

// Counts sent from the browser. Numbers only, see lib/tally.ts. The IP is used for the rate limit and
// not kept with the count. Body: { event: 'returned' | 'chart_view' | 'library_view' | 'panel_open', within7?: boolean };
// an empty body is the old 'returned' call. Each event has its own daily cap per IP.
const CAP: Record<string, number> = { returned: 3, chart_view: 100, library_view: 100, panel_open: 300 }
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()
  const body = (typeof req.body === 'object' && req.body) || {}
  const event = typeof body.event === 'string' && CAP[body.event] ? body.event : 'returned'
  if (await rateLimit(`tally:${event}:${getClientIp(req)}`, CAP[event], 24 * 60 * 60 * 1000)) {
    const user = await getUser({ req, res })
    if (!user?.is_admin) {
      if (event === 'returned') await tally(...(body.within7 ? ['returned', 'returned_7'] as const : ['returned'] as const))
      // A chart without a written profile is a chart page too, so panels per view stays right.
      else if (event === 'library_view') await tally('chart_view', 'library_view')
      else await tally(event as 'chart_view' | 'panel_open')
    }
  }
  return res.status(204).end()
})
