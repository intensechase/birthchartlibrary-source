// Rising signs: one home for the topic (owner 12/6, "no duplicate rising sign
// info... one spot"). The text was written as blog posts; it now lives on
// /rising-signs and /rising-signs/<sign>, and the posts redirect there
// (lib/blog-moved.ts). The rows stay in blog_articles, read by slug here, so
// the admin article editor still edits them.
//
// Elsewhere the topic is only summarized and linked: profile and chart cards
// (ASC_IN_SIGN, a short read of that one chart), the calculators, sign pages.
import { queryOne } from '@/lib/db'

export const risingPostSlug = (sign: string) => `${sign.toLowerCase()}-rising-what-it-means`
export const RISING_GUIDE_SLUG = 'what-your-rising-sign-means'

export async function risingPost(slug: string): Promise<{ title: string; description: string; content: string } | null> {
  return queryOne<{ title: string; description: string; content: string }>(
    'SELECT title, description, content FROM blog_articles WHERE slug = $1 AND published = true',
    [slug],
  )
}

/**
 * One line per sign from the guide's sign-by-sign section ("Aries Rising
 * projects a bold, direct, and energetic first impression." -> "A bold,
 * direct, and energetic first impression."), for the hub's list.
 */
export function guideSignLines(html: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of html.matchAll(/<strong>([A-Z][a-z]+) Rising<\/strong>\s*([^.<]+\.)/g)) {
    const line = m[2].trim().replace(/^projects\s+/i, '')
    out[m[1]] = line.charAt(0).toUpperCase() + line.slice(1)
  }
  return out
}

/**
 * The complete guide minus its sign-by-sign section (the twelve sign pages
 * carry that now), as [heading, html] pairs.
 */
export function guideSections(html: string): { head: string; html: string }[] {
  return html
    .split(/<h2[^>]*>/i)
    .slice(1)
    .map(part => {
      const [head, ...rest] = part.split(/<\/h2>/i)
      return { head: head.replace(/<[^>]+>/g, '').trim(), html: rest.join('').trim() }
    })
    .filter(s => !/complete guide/i.test(s.head))
}
