import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import { topicCard } from '@/lib/share/topic-card'
import { CardArt, PLAIN, WIDE } from '@/lib/share/og-frame'

export const config = { runtime: 'edge' }

// Link-preview card for learning pages, in the house look (docs/guide/9-share-images.md), drawn by the
// shared frame (lib/share/og-frame.tsx) like every other /api/og route; this one runs on the edge, so it
// fetches its fonts instead of reading them from disk (lib/share/og-node.tsx).
//
// Guide rule 1: the URL names a page (?k=sign/leo), never the words. topicCard() looks the words up,
// so nobody can make a Birth Chart Library image that says anything. ?n= is digits only (the glossary
// count). Old links with ?title= get the plain branded card.

const outfit = fetch(new URL('../../../assets/og/outfit-700.ttf', import.meta.url)).then(r => r.arrayBuffer())
const figtree = fetch(new URL('../../../assets/og/figtree-400.ttf', import.meta.url)).then(r => r.arrayBuffer())

export default async function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const key = (searchParams.get('k') ?? '').slice(0, 80)
  const card = key ? topicCard(key, searchParams.get('n')) : null
  return new ImageResponse(<CardArt card={card ?? PLAIN} L={WIDE} seed={card ? key : 'plain'} />, {
    width: WIDE.W,
    height: WIDE.H,
    fonts: [
      { name: 'Outfit', data: await outfit, weight: 700, style: 'normal' },
      { name: 'Figtree', data: await figtree, weight: 400, style: 'normal' },
    ],
  })
}
