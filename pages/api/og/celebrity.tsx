// Celebrity share image: /api/og/celebrity?slug=tom-hanks. The slug names the page; the name and signs
// come from the database (guide 9 rule 1). Held, unserved or blocklisted people get the plain card.
import type { NextApiRequest, NextApiResponse } from 'next'
import { WIDE } from '@/lib/share/og-frame'
import { celebCard } from '@/lib/share/person-card'
import { celebRow } from '@/lib/share/celeb-row'
import { sendCard, param } from '@/lib/share/og-node'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const slug = param(req.query.slug)
  let card = null
  try { card = celebCard(await celebRow(slug)) } catch { /* plain card */ }
  await sendCard(res, card, WIDE, slug, 86400)
}
