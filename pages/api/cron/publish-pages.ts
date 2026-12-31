import type { NextApiRequest, NextApiResponse } from 'next'
import { timingSafeEqual } from 'crypto'
import { env } from '@/lib/env'
import { apiHandler } from '@/lib/apiHandler'
import { safeRevalidate } from '@/lib/revalidate'
import { purgeUrls } from '@/lib/content/cloudflare'
import { forgetReadings } from '@/lib/content/read'
import { forgetSiteTexts } from '@/lib/content/site-texts'

// Rebuild + Cloudflare-purge the pages a script's text writes touched (phase 2 step 2b).
// Called by lib/content/apply.ts publishPages() from INSIDE the app container over SSH, so the
// cron secret never leaves the server. GET + bearer, like the other cron routes (mutating methods
// without an Origin header are refused by apiHandler on purpose).
// Only the page families a reading text appears on (lib/content/write.ts usedOn, 12/11): even with the secret,
// this can do nothing else. 12/11: widened from /interpretations only, after a script write to an aspect row was refused.
// 12/20: plus the Chinese zodiac pages (site_texts cz-*), built at deploy time and otherwise waiting for one,
// and the love articles (site_texts love), which otherwise refresh weekly.
// 12/30: plus the famous couples' comparisons (site_texts synastry, overlay), which also refresh weekly.
// 12/30: plus the home page, the library page, and /method, which show how many library charts are open (library_settings.open_batch).
// 12/30: plus the box pages (/celebrity-birth-charts/category/...), whose sizes come from library_boxes.
const ALLOWED = /^\/((interpretations|astrology-aspects|zodiac-signs|astrology-houses|astrology-planets|compatibility|chinese-zodiac|love|rising-signs)\/[a-z0-9-]+|chinese-zodiac\/year\/\d{4}|rising-signs|celebrity-birth-charts\/compare\/[a-z0-9-]+-vs-[a-z0-9-]+|celebrity-birth-charts(\/category\/[a-z-]+)?|method|)$/
const MAX = 100

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const authHeader = req.headers.authorization
  const expected = `Bearer ${env.cronSecret}`
  if (!authHeader || !env.cronSecret || authHeader.length !== expected.length ||
      !timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected))) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  const paths = String(req.query.paths ?? '').split(',').map(s => s.trim()).filter(Boolean)
  const bad = paths.filter(p => !ALLOWED.test(p))
  if (!paths.length || paths.length > MAX || bad.length) {
    return res.status(400).json({ error: `paths: 1-${MAX} reading page paths`, bad })
  }
  forgetReadings() // a script wrote from another process: drop every cached type before rebuilding
  forgetSiteTexts() // the same for site_texts (card texts, Chinese zodiac, ...)
  await safeRevalidate(res, paths)
  const r = await purgeUrls(paths)
  return res.status(200).json({ revalidated: paths.length, purged: r.ok })
})
