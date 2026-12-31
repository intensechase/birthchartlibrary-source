import type { NextApiRequest, NextApiResponse } from 'next'
import { verifyTurnstile } from '@/lib/turnstile'
import { rateLimit } from '@/lib/rate-limit'
import { isRealDate, validateCoordinates } from '@/lib/validate'
import { getClientIp } from '@/lib/request'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import { buildChart } from '@/lib/swisseph/buildChart'
import type { RelationshipType } from '@/lib/swisseph/synastry'
import { comparePair, dayOf, type Side } from '@/lib/swisseph/compare'
import { queryOne } from '@/lib/db'
import { ADB_URL_SQL, QUALITY_BIO_SQL } from '@/lib/celebrities'
import { apiHandler } from '@/lib/apiHandler'
import { getLibraryPerson } from '@/lib/library-charts'
import { isOwner, siteMayOpen, visitorMayOpen } from '@/lib/library-limits'
import { calculateBirthChart } from '@/lib/swisseph/calculate'
import { compareTexts } from '@/lib/content/compare-texts'

interface PersonInput {
  birthDate: string
  birthTime?: string
  birthLat: number
  birthLng: number
  name?: string
  slug?: string   // a celebrity: their stored chart is used, the one on their page
}

/** Null = this visitor, or the whole site, has opened enough library charts for now. */
async function side(person: PersonInput, mayOpen: (dailyLimit: number) => Promise<boolean>): Promise<Side & { adb: string | null } | null> {
  if (person.slug) {
    const r = await queryOne<{ chart_data: BirthChartData | null; d: string; lat: string | number | null; lng: string | number | null; timed: boolean; adb: string | null }>(
      `SELECT chart_data, to_char(birth_date, 'YYYY-MM-DD') AS d, birth_lat AS lat, birth_lng AS lng, ${ADB_URL_SQL},
              (birth_time IS NOT NULL AND metadata->>'rodden_rating' IN ('AA','A','B')) AS timed
       FROM celebrities WHERE slug = $1 AND chart_data IS NOT NULL AND ${QUALITY_BIO_SQL}`, [person.slug])
    if (r?.chart_data) {
      const chart = (typeof r.chart_data === 'string' ? JSON.parse(r.chart_data) : r.chart_data) as BirthChartData
      return { chart, timed: !!r.timed, day: r.timed ? undefined : await dayOf(chart, r.d, r.lat, r.lng), adb: r.timed ? r.adb : null }
    }
    // A library chart: from the recorded moment, the same as its page, so no time zone is looked up.
    const p = r ? null : await getLibraryPerson(person.slug)
    if (p && !await mayOpen(p.daily_limit)) return null
    if (p) return { chart: await calculateBirthChart(p.jd_ut, Number(p.lat), Number(p.lng)), timed: true, day: undefined, adb: p.link }
  }
  const time = person.birthTime?.slice(0, 5)
  const chart = (await buildChart(person.birthDate, time, person.birthLat, person.birthLng)).chartData
  return { chart, timed: !!time, day: time ? undefined : await dayOf(chart, person.birthDate, person.birthLat, person.birthLng), adb: null }
}

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ip = getClientIp(req)
  if (!await rateLimit(`synastry:${ip}`, 10, 3600000)) {
    return res.status(429).json({ error: 'Rate limit reached. Try again in an hour.' })
  }

  const { personA, personB, turnstileToken, relationshipType } = req.body
  const VALID_TYPES: RelationshipType[] = ['romantic', 'friendship', 'work', 'family', 'siblings', 'rivals']
  const relType: RelationshipType = VALID_TYPES.includes(relationshipType) ? relationshipType : 'romantic'

  if (!personA?.birthDate || !personB?.birthDate || !turnstileToken) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  for (const person of [personA, personB] as PersonInput[]) {
    if (person.slug !== undefined && (typeof person.slug !== 'string' || person.slug.length > 120)) return res.status(400).json({ error: 'Invalid person' })
    if (person.birthTime !== undefined && !/^\d{2}:\d{2}(:\d{2})?$/.test(String(person.birthTime))) return res.status(400).json({ error: 'Invalid birth time' })
    if (!person.slug && !isRealDate(person.birthDate) || !/^\d{4}-\d{2}-\d{2}$/.test(String(person.birthDate))) {
      return res.status(400).json({ error: 'Invalid birth date' })
    }
    const coordError = validateCoordinates(person.birthLat, person.birthLng)
    if (coordError) return res.status(400).json({ error: coordError })
  }

  const valid = await verifyTurnstile(turnstileToken)
  if (!valid) return res.status(403).json({ error: 'Challenge verification failed' })

  // The answer holds the whole chart, so a library chart counts here like opening its page (security check 12/30).
  const mayOpen = async (dailyLimit: number) => await visitorMayOpen(ip, () => isOwner({ req, res })) && siteMayOpen(dailyLimit)
  const [a, b] = await Promise.all([side(personA, mayOpen), side(personB, mayOpen)])
  if (!a || !b) return res.status(429).json({ error: 'You’ve opened as many library charts as we can show for now. Please try again later.' })
  const { aspects, overlays, score, signsA, signsB } = comparePair(await compareTexts(), a, b, relType)

  return res.status(200).json({
    chartA: a.chart,
    chartB: b.chart,
    timeKnownA: a.timed,
    timeKnownB: b.timed,
    signsA,
    signsB,
    adbA: a.adb,
    adbB: b.adb,
    aspects,
    overlays,
    score,
    relationshipType: relType,
  })
})
