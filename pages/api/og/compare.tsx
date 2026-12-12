// Compare share image: /api/og/compare?pair=tom-hanks-vs-rita-wilson. Both people looked up; both
// must have a public page and pass the blocklist, or the plain card (guide 9).
import type { NextApiRequest, NextApiResponse } from 'next'
import { WIDE } from '@/lib/share/og-frame'
import { compareCard } from '@/lib/share/person-card'
import { sendCard, param } from '@/lib/share/og-node'
import { celebRow } from '@/lib/share/celeb-row'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const pair = param(req.query.pair, 200)
  const i = pair.lastIndexOf('-vs-')
  let card = null
  if (i > 0) {
    try {
      const [a, b] = await Promise.all([celebRow(pair.slice(0, i)), celebRow(pair.slice(i + 4))])
      card = compareCard(a, b)
    } catch { /* plain card */ }
  }
  await sendCard(res, card, WIDE, pair, 86400)
}
