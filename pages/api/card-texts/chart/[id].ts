import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { getUser } from '@/lib/auth'
import { loadSavedChart, chartDataOf, savedChartView } from '@/lib/redesign/saved-chart'
import { takeExtras, type PageExtras } from '@/lib/redesign/card-texts'

// A saved personal chart's card bodies + Whole Sign layer (page weight, 12/13; the celebrity version is
// ../[slug].ts). Same access check and build recipe as the page (lib/redesign/saved-chart.ts): the owner, or anyone
// while the chart is public; everyone else gets the same 404 as a chart that doesn't exist. Built fresh each time:
// few readers, and a privacy switch or a sign-out must take effect at once. ?v= is the page's version tag; it only
// keeps the browser from reusing an older copy.
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const found = await loadSavedChart(String(req.query.id ?? ''), await getUser({ req, res }))
  const chartData = found ? chartDataOf(found.chart) : null
  if (!found || !chartData) return res.status(404).json({ error: 'Not found' })
  const view = await savedChartView(found.chart, chartData, found.isOwner)
  const texts: PageExtras = { main: takeExtras(view) }
  // Private to this browser: never kept by Cloudflare or anything shared in between.
  res.setHeader('Cache-Control', 'private, max-age=3600')
  res.setHeader('Vary', 'Cookie')
  return res.status(200).json(texts)
})
