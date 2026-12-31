import type { NextApiRequest, NextApiResponse } from 'next'
import crypto from 'crypto'
import { getUser } from '@/lib/auth'
import { query as dbQuery } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { rateLimit } from '@/lib/rate-limit'
import { checkChartFields, saveChart } from '@/lib/save-chart'
import { daySpans } from '@/lib/day-span'
import { validateCoordinates } from '@/lib/validate'

const TYPES = ['romantic', 'friendship', 'work', 'family', 'siblings', 'rivals']
const MAX_SAVED = 300_000 // characters

function generateHash(): string {
  return crypto.randomBytes(6).toString('hex')
}

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getUser({ req, res })
  if (!user) return res.status(401).json({ error: 'Unauthorized' })

  const { personA, personB, chartA, chartB, aspects, score, relationshipType } = req.body

  if (!personA || !personB || !chartA || !chartB || !aspects || !score) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  // Everything here comes from the browser and is stored, so its size and how often are both limited (security check 12/30): one account
  // could otherwise fill the database disk.
  const text = (v: unknown, max: number) => v === undefined || v === null || (typeof v === 'string' && v.length <= max)
  const badPerson = (p: Record<string, unknown>) => typeof p !== 'object' || !text(p.name, 200) || !text(p.birthCity, 500) || !text(p.birthDate, 10)
  if (badPerson(personA) || badPerson(personB) || typeof chartA !== 'object' || typeof chartB !== 'object' || !Array.isArray(aspects)
    || JSON.stringify([chartA, chartB, aspects, score]).length > MAX_SAVED) return res.status(400).json({ error: 'Invalid value' })
  if (!await rateLimit(`compare-save:${user.id}`, 30, 3600000)) return res.status(429).json({ error: 'Too many saves in a short time. Wait a while and try again.' })

  // What is kept about each person: whether the birth time was known decides the
  // rising sign and the range when the page is opened later. With no time, where each
  // planet stood at both midnights is kept too, so the range comes out the same.
  // The coordinates themselves are not kept.
  const day = async (p: Record<string, unknown>) => {
    if (p.timeKnown === true || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.birthDate)) || validateCoordinates(p.lat, p.lng)) return {}
    try { return { day: await daySpans(String(p.birthDate), Number(p.lat), Number(p.lng)) } } catch { return {} }
  }
  const keep = async (p: Record<string, unknown>) => ({
    ...(await day(p)),
    name: p.name, birthDate: p.birthDate, birthCity: p.birthCity, timeKnown: p.timeKnown === true,
    ...(typeof p.slug === 'string' && /^[a-z0-9-]{1,120}$/.test(p.slug) ? { slug: p.slug } : {}),
  })

  const hash = generateHash()

  // Explicit JSON.stringify for every JSONB column. pg auto-serializes JS
  // objects to JSON but JS arrays to Postgres array literals (`{...}`), which
  // Postgres can't parse as JSON. `aspects` is an array, so without this it
  // throws "invalid input syntax for type json". Stringifying uniformly
  // makes the intent explicit and safe for any value shape.
  await dbQuery(
    `INSERT INTO synastry_readings (hash, user_id, person_a, person_b, chart_a, chart_b, aspects, score, relationship_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      hash,
      user.id,
      JSON.stringify(await keep(personA)),
      JSON.stringify(await keep(personB)),
      JSON.stringify(chartA),
      JSON.stringify(chartB),
      JSON.stringify(aspects),
      JSON.stringify(score),
      TYPES.includes(relationshipType) ? relationshipType : 'romantic',
    ]
  )

  // "Also save {name}'s chart to my library": a person typed in by hand on the
  // compare page, saved as one of the reader's charts for next time. Shares
  // the chart form's per-account limit; a failure here never loses the reading.
  let savedChartId: string | null = null
  const saveB = req.body.saveB
  if (saveB && typeof saveB === 'object' && !checkChartFields(saveB) && await rateLimit(`chart:${user.id}`, 20, 3600000)) {
    try {
      savedChartId = await saveChart(user, { ...saveB, isForSelf: false })
    } catch { /* reading is saved; chart can be added from the chart form */ }
  }

  return res.status(200).json({ hash, url: `/synastry/${hash}`, savedChartId })
})
