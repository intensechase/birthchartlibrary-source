import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { QUALITY_BIO_SQL } from '@/lib/celebrities'
import { getLibraryPerson } from '@/lib/library-charts'
import { siteMayOpen, visitorMayOpen, isOwner } from '@/lib/library-limits'

interface Row {
  name: string; birth_date: string; birth_time: string | null; birth_city: string
  birth_lat: string | number | null; birth_lng: string | number | null; timed: boolean
}

// One person's birth details, for the comparison tool. Only people with a public
// page, and a birth time only when it is rated AA, A or B: the same rule the
// compare pages use, so both give the same match. Rate limited, because the
// Astro-Databank license does not allow large sets to be copied out.
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  if (!await rateLimit(`celeb-lookup:${getClientIp(req)}`, 60, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Too many requests. Try again in an hour.' })
  }

  const slug = req.query.slug
  if (typeof slug !== 'string' || !slug) return res.status(400).json({ error: 'Missing slug' })

  const celeb = await queryOne<Row>(
    `SELECT name, birth_date, birth_time, birth_city, birth_lat, birth_lng,
            (birth_time IS NOT NULL AND metadata->>'rodden_rating' IN ('AA','A','B')) AS timed
     FROM celebrities WHERE slug = $1 AND ${QUALITY_BIO_SQL}`,
    [slug]
  )
  // No written profile: a library chart (owner 12/30), under the same limits as opening its page.
  if (!celeb) {
    const tooMany = 'You’ve opened as many library charts as we can show for now. Please try again later.'
    if (!await visitorMayOpen(getClientIp(req), () => isOwner({ req, res }))) return res.status(429).json({ error: tooMany })
    const p = await getLibraryPerson(slug)
    if (!p) return res.status(404).json({ error: 'Not found' })
    if (!await siteMayOpen(p.daily_limit)) return res.status(429).json({ error: tooMany })
    return res.status(200).json({ slug: p.slug, name: p.name, birthDate: p.birth_date, birthTime: p.birth_time, birthCity: p.place, birthLat: Number(p.lat), birthLng: Number(p.lng), hasBirthTime: true })
  }
  if (celeb.birth_lat === null || celeb.birth_lng === null) return res.status(404).json({ error: 'Not found' })

  return res.status(200).json({
    slug,
    name: celeb.name,
    birthDate: celeb.birth_date.split('T')[0],
    birthTime: celeb.timed ? celeb.birth_time : '',
    birthCity: celeb.birth_city,
    // Stored coordinates, the ones the person's own chart was made with.
    birthLat: Number(celeb.birth_lat),
    birthLng: Number(celeb.birth_lng),
    hasBirthTime: !!celeb.timed,
  })
})
