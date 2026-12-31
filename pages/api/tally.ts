import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { isOwnVisit } from '@/lib/own-visits'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { tally } from '@/lib/tally'
import { countName } from '@/lib/daily-names'
import { countMemberDay } from '@/lib/member-days'
import { getUser } from '@/lib/auth'

// Counts sent from the browser. Numbers only, see lib/tally.ts. The IP is used for the rate limit and
// not kept with the count. Body: { event: 'returned' | 'chart_view' | 'library_view' | 'panel_open', within7?: boolean };
// 'miss' and 'from' carry only a name (lib/daily-names.ts), and a chart view may carry the chart's slug.
// an empty body is the old 'returned' call. Each event has its own daily cap per IP.
const CAP: Record<string, number> = { returned: 3, chart_view: 100, library_view: 100, panel_open: 300, miss: 40, from: 10, my_chart: 60 }
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()
  const body = (typeof req.body === 'object' && req.body) || {}
  const event = typeof body.event === 'string' && CAP[body.event] ? body.event : 'returned'
  if (await rateLimit(`tally:${event}:${getClientIp(req)}`, CAP[event], 24 * 60 * 60 * 1000)) {
    if (!await isOwnVisit(req, res)) {
      if (event === 'my_chart') { const member = await getUser({ req, res }); if (member) await countMemberDay(member.id); return res.status(204).end() }
      if (event === 'miss' || event === 'from') { await countName(event, body.name); return res.status(204).end() }
      if (event === 'chart_view' || event === 'library_view') await countName('chart', body.name)
      if (event === 'returned') await tally(...(body.within7 ? ['returned', 'returned_7'] as const : ['returned'] as const))
      // A chart without a written profile is a chart page too, so panels per view stays right.
      else if (event === 'library_view') await tally('chart_view', 'library_view')
      else await tally(event as 'chart_view' | 'panel_open')
    }
  }
  return res.status(204).end()
})
