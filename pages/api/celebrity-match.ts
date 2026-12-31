import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { findTwins } from '@/lib/celebrity-twins'
import { SIGN_LIST } from '@/lib/constants'
import { visitorMaySearch } from '@/lib/library-limits'
import { MATCH_MAX, MATCH_PAGE } from '@/lib/match-list'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'

// Celebrity twins (lib/celebrity-twins.ts), ten at a time. `results` is written profiles only: it feeds the share picture.
const isSign = (v: unknown): v is string => typeof v === 'string' && SIGN_LIST.includes(v)

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const b = (req.body ?? {}) as Record<string, unknown>
  if (!isSign(b.sun) || !isSign(b.moon)) return res.status(400).json({ error: 'Pick a Sun sign and a Moon sign.' })
  const skip = b.skip === undefined ? 0 : Number(b.skip)
  if (!(Number.isInteger(skip) && skip >= 0 && skip < MATCH_MAX && skip % MATCH_PAGE === 0)) return res.status(400).json({ error: 'Nothing there.' })
  const ip = getClientIp(req)
  if (!await rateLimit(`celeb-search:${ip}`, 60, 60 * 1000)) return res.status(429).json({ error: 'Too many searches. Please try again in a minute.' })

  const sign = (v: unknown) => (isSign(v) ? v : undefined)
  const { results, all, total, checked } = await findTwins({ sun: b.sun, moon: b.moon, rising: sign(b.rising) ?? null, venus: sign(b.venus), mars: sign(b.mars), mercury: sign(b.mercury) }, await visitorMaySearch(ip))
  res.status(200).json({ results, people: all.slice(skip, skip + MATCH_PAGE), more: all.length > skip + MATCH_PAGE, total, checked })
})
