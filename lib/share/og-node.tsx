// Draws a share card from a Node API route (the routes that look things up in the database).
// The edge topic route fetches its fonts; here they are read once from assets/og (OFL, see its README;
// next.config's outputFileTracingIncludes puts them in the standalone build).
import { readFile } from 'fs/promises'
import path from 'path'
import { ImageResponse } from 'next/og'
import type { NextApiResponse } from 'next'
import { CardArt, PLAIN, type Card, type Layout } from './og-frame'

let fonts: Promise<[Buffer, Buffer]> | null = null
const loadFonts = () => (fonts ??= Promise.all([
  readFile(path.join(process.cwd(), 'assets/og/outfit-700.ttf')),
  readFile(path.join(process.cwd(), 'assets/og/figtree-400.ttf')),
]))

// maxAge: how long Cloudflare and browsers may keep it. A reader's chart can be made private again,
// so its card is kept briefly; library pages for a day.
export async function sendCard(res: NextApiResponse, card: Card | null, L: Layout, seed: string, maxAge: number) {
  const [outfit, figtree] = await loadFonts()
  const img = new ImageResponse(<CardArt card={card ?? PLAIN} L={L} seed={card ? seed : 'plain'} />, {
    width: L.W,
    height: L.H,
    fonts: [
      { name: 'Outfit', data: outfit, weight: 700, style: 'normal' },
      { name: 'Figtree', data: figtree, weight: 400, style: 'normal' },
    ],
  })
  const buf = Buffer.from(await img.arrayBuffer())
  res.setHeader('Content-Type', 'image/png')
  res.setHeader('Cache-Control', `public, max-age=${maxAge}, s-maxage=${maxAge}`)
  res.status(200).send(buf)
}

// First value of a query param, trimmed to a sane length; the route then checks its shape.
export const param = (v: string | string[] | undefined, max = 120) => (Array.isArray(v) ? v[0] : v ?? '').slice(0, max)
