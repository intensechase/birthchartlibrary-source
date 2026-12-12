// A reader's chart share image: /api/og/chart?id=<chart id> (&sq=1 for the 1080 square download).
// Drawn only for a public chart, from the stored chart; no birth date, time or place on it (guide 9).
// Private or unknown: the plain card. Kept 10 minutes, since a chart can be made private again.
import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne, parseJsonb } from '@/lib/db'
import { decryptBirthFields } from '@/lib/crypto'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import { WIDE, SQUARE } from '@/lib/share/og-frame'
import { chartCard } from '@/lib/share/person-card'
import { sendCard, param } from '@/lib/share/og-node'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = param(req.query.id, 40)
  const L = param(req.query.sq) === '1' ? SQUARE : WIDE
  let card = null
  if (UUID.test(id)) {
    try {
      const row = await queryOne<{ label: string | null; is_public: boolean; chart_data: unknown; birth_time: string | null; birth_time_enc: string | null }>(
        'SELECT label, is_public, chart_data, birth_time, birth_time_enc FROM birth_charts WHERE id = $1', [id])
      if (row?.is_public) {
        const chart = parseJsonb<BirthChartData | null>(row.chart_data)
        const sign = (k: string) => chart?.planets.find(p => p.planet === k)?.sign ?? null
        card = chartCard({ label: row.label, is_public: true, sun: sign('SUN'), moon: sign('MOON'), rising: chart?.ascendantSign ?? null, timed: !!decryptBirthFields(row).birth_time })
      }
    } catch { /* plain card */ }
  }
  await sendCard(res, card, L, id, 600)
}
