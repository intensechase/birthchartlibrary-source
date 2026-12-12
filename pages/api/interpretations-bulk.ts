import type { NextApiRequest, NextApiResponse } from 'next'

// RETIRED 2026-12-11 (owner OK; step 7 plan Q3). This served placement texts to the old celebrity chart panel
// (CelebrityChart, deleted 12/10 in phase 2 step 6a); no page has called it since. BCL keeps no request log
// (Cloudflare tunnel straight to the app), so an outside caller can't be ruled out: answer 410 Gone, the
// clear "removed for good" signal, rather than a silent 404. Reading texts: lib/content/read.ts.
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400')
  return res.status(410).json({ error: 'Gone: this endpoint was retired on 2026-12-11.' })
}
