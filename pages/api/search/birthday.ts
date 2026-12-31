import type { NextApiRequest, NextApiResponse } from 'next'
import { query } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { ADB_URL_SQL, QUALITY_BIO_SQL } from '@/lib/celebrities'
import { libraryBirthdayDecades, libraryBirthdayPage, searchLibraryBirthday } from '@/lib/library-charts'
import { visitorMayBrowse, visitorMaySearch } from '@/lib/library-limits'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import type { SearchHit } from '@/lib/search-hit'

// Who was born on a day of the year. Never everyone: a few at a time, and `more` says there are others.
const LIMIT = 10
const MAX_SKIP = 40 // so 50 people at most for one decade
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const whole = (v: unknown) => (typeof v === 'string' && /^\d{1,4}$/.test(v) ? Number(v) : NaN)

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const month = whole(req.query.month), day = whole(req.query.day), year = req.query.year === undefined ? null : whole(req.query.year)
  if (!(month >= 1 && month <= 12) || !(day >= 1 && day <= DAYS[month - 1]) || Number.isNaN(year)) return res.status(400).json({ error: 'Pick a month and a day.' })
  const ip = getClientIp(req)
  if (!await rateLimit(`celeb-search:${ip}`, 60, 60 * 1000)) return res.status(429).json({ error: 'Too many searches. Please try again in a minute.' })

  const monthDay = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  // The birthday pages already show the written profiles, so they ask for the other charts only, by decade.
  if (req.query.only === 'charts') {
    const decade = req.query.decade === undefined ? null : String(req.query.decade), skip = req.query.skip === undefined ? 0 : whole(req.query.skip)
    const moon = req.query.moon === undefined ? null : String(req.query.moon)
    if (moon !== null && !SIGN_NAMES.includes(moon as never)) return res.status(400).json({ error: 'Pick a sign.' })
    if ((decade !== null && !/^(old|\d{3}0)$/.test(decade)) || !(skip % LIMIT === 0 && skip <= MAX_SKIP)) return res.status(400).json({ error: 'Pick a decade.' })
    if (!await visitorMayBrowse(ip)) return res.status(429).json({ error: 'Too many searches today. Please try again tomorrow.' })
    const [found, decades] = await Promise.all([libraryBirthdayPage(monthDay, decade, moon, skip, LIMIT + 1), libraryBirthdayDecades(monthDay)])
    return res.status(200).json({ people: found.slice(0, LIMIT), more: found.length > LIMIT && skip < MAX_SKIP, decades })
  }

  // One more than we show, so we know if there are others.
  const profiles = await query<SearchHit>(
    `SELECT name, slug, sun_sign, moon_sign, birth_date::text AS born, ${ADB_URL_SQL} FROM celebrities
      WHERE ${QUALITY_BIO_SQL} AND to_char(birth_date, 'MM-DD') = $1 AND ($2::int IS NULL OR extract(year FROM birth_date) = $2)
      ORDER BY (metadata->>'monthly_views')::int DESC NULLS LAST, name LIMIT $3`, [monthDay, year, LIMIT + 1])
  const charts = profiles.length <= LIMIT && await visitorMaySearch(ip)
    ? await searchLibraryBirthday(monthDay, year, LIMIT + 1).catch((err): SearchHit[] => { console.error('[library] birthday search failed', err); return [] })
    : []
  const all = [...profiles, ...charts]
  return res.status(200).json({ people: all.slice(0, LIMIT), more: all.length > LIMIT })
})
