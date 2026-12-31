import type { NextApiRequest, NextApiResponse } from 'next'
import { query } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { ADB_URL_SQL, FRONT_PAGE_OK_SQL, QUALITY_BIO_SQL } from '@/lib/celebrities'
import { CELEBRITY_RANK } from '@/lib/celebrity-rank'
import { SIGN_LIST } from '@/lib/constants'
import { isFeaturable } from '@/lib/social-blocklist'
import { libraryMatches } from '@/lib/library-charts'
import { visitorMaySearch } from '@/lib/library-limits'
import { MATCH_MAX, MATCH_PAGE, mergeMatches, type MatchPerson } from '@/lib/match-list'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'

// People whose signs match the reader's. The Big Three come first (how many are
// shared), then Venus, Mars and Mercury when the reader's chart has them. A rising
// sign counts only for people with a birth time. Nothing is stored.
// Library charts join the list too (owner 12/30/2026), ten at a time and never everyone. `results` is written profiles only: it feeds the share picture.
interface Row {
  name: string; slug: string; sun_sign: string | null; moon_sign: string | null; rising_sign: string | null; birth_time: string | null; adb: string | null
  born: string | null; birth_city: string | null; category: string | null; rating: string | null
  chart_data: { planets?: { planet: string; sign: string }[] } | null
}
const rank = new Map(CELEBRITY_RANK.map((s, i) => [s, i]))
const rankOf = (slug: string) => rank.get(slug) ?? 99999
const isSign = (v: unknown): v is string => typeof v === 'string' && SIGN_LIST.includes(v)

// "Athlete, Entertainer" and "public-figure" become "Athlete" and "Public figure".
const jobOf = (category: string | null) => { const c = (category ?? '').split(',')[0].replace(/-/g, ' ').trim().toLowerCase(); return c ? c[0].toUpperCase() + c.slice(1) : undefined }

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const b = (req.body ?? {}) as Record<string, unknown>
  if (!isSign(b.sun) || !isSign(b.moon)) return res.status(400).json({ error: 'Pick a Sun sign and a Moon sign.' })
  const rising = isSign(b.rising) ? b.rising : null

  const skip = b.skip === undefined ? 0 : Number(b.skip)
  if (!(Number.isInteger(skip) && skip >= 0 && skip < MATCH_MAX && skip % MATCH_PAGE === 0)) return res.status(400).json({ error: 'Nothing there.' })
  const ip = getClientIp(req)
  if (!await rateLimit(`celeb-search:${ip}`, 60, 60 * 1000)) return res.status(429).json({ error: 'Too many searches. Please try again in a minute.' })

  const rows = await query<Row>(
    `SELECT name, slug, sun_sign, moon_sign, rising_sign, birth_time, chart_data, ${ADB_URL_SQL},
            to_char(birth_date, 'FMYYYY') AS born, birth_city, category, CASE WHEN birth_time IS NOT NULL THEN metadata->>'rodden_rating' END AS rating
     FROM celebrities
     WHERE (sun_sign = $1 OR moon_sign = $2 OR (rising_sign = $3 AND birth_time IS NOT NULL)) AND ${QUALITY_BIO_SQL} AND ${FRONT_PAGE_OK_SQL}`,
    [b.sun, b.moon, rising],
  )
  // Owner 12/1: nobody on the social blocklist is offered as anyone's twin (page and share card).
  const scored = rows.filter(r => isFeaturable(r.name)).map(r => {
    const big: string[] = [], more: string[] = []
    if (r.sun_sign === b.sun) big.push('Sun')
    if (r.moon_sign === b.moon) big.push('Moon')
    if (rising && r.birth_time && r.rising_sign === rising) big.push('rising')
    const signOf = (id: string) => r.chart_data?.planets?.find(x => x.planet === id)?.sign
    for (const [key, id, label] of [['venus', 'VENUS', 'Venus'], ['mars', 'MARS', 'Mars'], ['mercury', 'MERCURY', 'Mercury']] as const) {
      if (isSign(b[key]) && signOf(id) === b[key]) more.push(label)
    }
    return { name: r.name, slug: r.slug, sun: r.sun_sign ?? '', moon: r.moon_sign ?? '', rising: r.birth_time ? r.rising_sign : null, big: big.length, shares: [...big, ...more], adb: r.adb, born: r.born, place: r.birth_city, job: jobOf(r.category), rating: r.rating }
  })
  scored.sort((x, y) => y.big - x.big || y.shares.length - x.shares.length || rankOf(x.slug) - rankOf(y.slug))

  // Everyone who shares all three, then two, then one, a page's worth of each.
  const results = [3, 2, 1].flatMap(n => scored.filter(x => x.big === n).slice(0, 12))
    .map(({ name, slug, sun, moon, rising: r, big, shares, adb }) => ({ name, slug, sun, moon, rising: r, big, shares, adb }))

  // Past the day's searches, or if the library can't be read, the written profiles still answer.
  const full = rising ? 3 : 2
  const library = await visitorMaySearch(ip) ? await libraryMatches({ sun: b.sun, moon: b.moon, rising }, full, MATCH_MAX) : null
  const written: MatchPerson[] = scored.map(x => ({ name: x.name, slug: x.slug, sun: x.sun, big: x.big, shares: x.shares, profile: true, job: x.job, born: x.born ?? undefined, place: x.place ?? undefined, rating: x.adb ? x.rating ?? undefined : undefined, adb: x.adb }))
  const all = mergeMatches(written, library?.people ?? [], library ? [full, full - 1].filter(n => n >= 2) : [3, 2, 1])
  res.status(200).json({
    results, people: all.slice(skip, skip + MATCH_PAGE), more: all.length > skip + MATCH_PAGE,
    // How many share them all. Null when only the written profiles were checked.
    total: library ? written.filter(p => p.big === full).length + library.total : null,
  })
})
