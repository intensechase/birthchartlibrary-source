import type { NextApiRequest, NextApiResponse } from 'next'
import { rateLimit } from '@/lib/rate-limit'
import { validateCoordinates } from '@/lib/validate'
import { getClientIp } from '@/lib/request'
import { buildChart } from '@/lib/swisseph/buildChart'
import { apiHandler } from '@/lib/apiHandler'
import { birthMs, saturnHouses } from '@/lib/saturn-return'

// Saturn's house for someone without an account (Saturn return calculator, owner 12/22). Works it out and forgets it:
// nothing is stored, and the answer is only Saturn's place and its house in both systems.
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'private, no-store')
  if (!await rateLimit(`saturn-house:${getClientIp(req)}`, 20, 3600000)) {
    return res.status(429).json({ error: 'That’s a lot of tries. Wait an hour and try again.' })
  }
  const { birthDate, birthTime, birthLat, birthLng } = req.body ?? {}
  if (typeof birthDate !== 'string' || birthMs(birthDate) === null) return res.status(400).json({ error: 'Invalid birth date' })
  if (typeof birthTime !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) return res.status(400).json({ error: 'Enter the birth time.' })
  const bad = validateCoordinates(birthLat, birthLng)
  if (bad) return res.status(400).json({ error: bad })
  const { chartData } = await buildChart(birthDate, birthTime, birthLat, birthLng)
  const s = chartData.planets.find(p => p.planet === 'SATURN')
  return res.status(200).json({ houses: saturnHouses(s?.longitude, chartData.ascendant, s?.house) })
})
