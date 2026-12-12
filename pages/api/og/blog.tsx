// Blog share image: /api/og/blog?slug=<post>. Title and category from the published post (guide 9
// rule 1); a draft, a future post or a made-up slug gets the plain card.
import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { WIDE } from '@/lib/share/og-frame'
import { blogCard, type BlogRow } from '@/lib/share/person-card'
import { sendCard, param } from '@/lib/share/og-node'
import { SLUG_RE } from '@/lib/share/celeb-row'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const slug = param(req.query.slug)
  let card = null
  if (SLUG_RE.test(slug)) {
    try {
      const today = new Date().toISOString().slice(0, 10)
      card = blogCard(await queryOne<BlogRow>(
        'SELECT title, category FROM blog_articles WHERE slug = $1 AND published = true AND publish_date <= $2', [slug, today]))
    } catch { /* plain card */ }
  }
  await sendCard(res, card, WIDE, slug, 86400)
}
