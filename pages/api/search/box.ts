import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { libraryBoxEras, libraryBoxPage } from '@/lib/library-charts'
import { ERA_RE, libraryBox } from '@/lib/library-boxes'
import { visitorMayBrowse } from '@/lib/library-limits'
import { SIGN_NAMES } from '@/lib/redesign/astro'

// Who is in a box (Musicians, Astrologers). Never everyone: ten at a time, and 50 at most for one choice. The license lets us show people, not hand out the list.
const LIMIT = 10
const MAX_SKIP = 40
const one = (v: unknown) => (typeof v === 'string' && v !== '' ? v : null)

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const box = one(req.query.box), sun = one(req.query.sun), moon = one(req.query.moon), born = one(req.query.born), skip = Number(one(req.query.skip) ?? 0)
  if (!box || !libraryBox(box)) return res.status(400).json({ error: 'Pick a box.' })
  if ([sun, moon].some(s => s && !SIGN_NAMES.includes(s as never))) return res.status(400).json({ error: 'Pick a sign.' })
  if (born && !ERA_RE.test(born)) return res.status(400).json({ error: 'Pick a time.' })
  if (!(Number.isInteger(skip) && skip >= 0 && skip <= MAX_SKIP && skip % LIMIT === 0)) return res.status(400).json({ error: 'Nothing there.' })
  const ip = getClientIp(req)
  if (!await rateLimit(`celeb-search:${ip}`, 60, 60 * 1000)) return res.status(429).json({ error: 'Too many searches. Please try again in a minute.' })
  if (!await visitorMayBrowse(ip)) return res.status(429).json({ error: 'Too many searches today. Please try again tomorrow.' })
  const [found, eras] = await Promise.all([libraryBoxPage(box, { sun, moon, era: born }, skip, LIMIT + 1), libraryBoxEras(box)])
  return res.status(200).json({ people: found.slice(0, LIMIT), more: found.length > LIMIT && skip < MAX_SKIP, eras })
})
