import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { getClientIp } from '@/lib/request'
import { getLibraryPerson } from '@/lib/library-charts'
import { libraryView, rememberedView } from '@/lib/library-view'
import { isRealCrawler } from '@/lib/crawler'
import { isOwner, siteMayOpen, visitorMayOpen } from '@/lib/library-limits'

// The card texts of a chart without a written profile (lib/library-view.ts). The page was just built, so this is normally answered
// from memory and doesn't count as another chart opened. Asked cold (after a restart, or by a script), it counts like the page does.
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('X-Robots-Tag', 'noindex')
  res.setHeader('Cache-Control', 'private, no-store')
  const slug = String(req.query.slug ?? ''), cold = !rememberedView(slug)
  const crawler = await isRealCrawler(req)
  if (cold && !crawler && !await visitorMayOpen(getClientIp(req), () => isOwner({ req, res }))) return res.status(429).json({ error: 'Please try again later.' })
  const p = await getLibraryPerson(slug)
  if (!p) return res.status(404).json({ error: 'Not found' })
  if (cold && !await siteMayOpen(p.daily_limit, crawler)) return res.status(503).json({ error: 'Please try again tomorrow.' })
  const { texts } = await libraryView(p)
  res.setHeader('Cache-Control', 'private, max-age=3600') // this browser only
  return res.status(200).json(texts)
})
