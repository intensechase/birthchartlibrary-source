import { ImageResponse } from 'next/og'
import { Glyph, Logo } from '@/lib/share/og-frame'
import { DISC, SIGN_NAMES, ELEMENT_OF, GROUP_COLOR } from '@/lib/redesign/astro'
import type { IconName } from '@/lib/icons/paths'

export const config = { runtime: 'edge' }

// The site's own link preview: the home page, and every page without a card of its own (pages/_app.tsx).
// Dusk instead of the night sky the topic cards use (owner 12/22: the old one was "just a blackish
// background" in a text message). Few words, big: a phone shows this about three inches wide.
// Changed the drawing? Raise the number in OG_HOME (lib/share/og-url.ts), or phones keep the old picture.
const outfit = fetch(new URL('../../../assets/og/outfit-700.ttf', import.meta.url)).then(r => r.arrayBuffer())
const figtree = fetch(new URL('../../../assets/og/figtree-400.ttf', import.meta.url)).then(r => r.arrayBuffer())

const CX = 880, CY = 315, R = 232, INNER = 172
const at = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const }
const PLANETS = [['SUN', 100], ['MOON', 220], ['VENUS', 340], ['MARS', 40], ['JUPITER', 160]] as const
const LINES = [[100, 220, '#8FB4FF'], [220, 340, '#8FB4FF'], [340, 100, '#8FB4FF'], [40, 160, '#FF9C8F'], [40, 220, '#FF9C8F']] as const
const STARS = [[70, 60], [300, 36], [520, 92], [610, 40], [1150, 70], [1120, 560], [500, 575], [40, 330], [560, 250]] as const

export default async function handler() {
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: 'flex', position: 'relative', fontFamily: 'Figtree', background: 'linear-gradient(155deg, #1B2160 0%, #3A3A94 42%, #7D5AAE 74%, #E9946F 100%)' }}>
        {STARS.map(([x, y], i) => <div key={i} style={{ position: 'absolute', left: x, top: y, width: 5, height: 5, borderRadius: 9, background: '#FFFFFF', opacity: 0.75 }} />)}
        <svg width={1200} height={630} viewBox="0 0 1200 630" style={{ position: 'absolute', left: 0, top: 0 }}>
          <circle cx={CX} cy={CY} r={R + 46} fill="#141938" fillOpacity={0.55} />
          <circle cx={CX} cy={CY} r={INNER} fill="#141938" fillOpacity={0.7} stroke="#C3CBFF" strokeOpacity={0.55} strokeWidth={2} />
          {LINES.map(([a, b, c], i) => { const p = at(a, 118), q = at(b, 118); return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={c} strokeWidth={4} /> })}
        </svg>
        {SIGN_NAMES.map((s, i) => {
          const [x, y] = at(180 + i * 30, R - 6)
          return <div key={s} style={{ position: 'absolute', left: x - 36, top: y - 36, width: 72, height: 72, borderRadius: 99, background: GROUP_COLOR[ELEMENT_OF[s]], display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Glyph name={s.toLowerCase() as IconName} size={44} /></div>
        })}
        {PLANETS.map(([p, d]) => {
          const [x, y] = at(d, 118)
          return <div key={p} style={{ position: 'absolute', left: x - 30, top: y - 30, width: 60, height: 60, borderRadius: 99, background: DISC[p], display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Glyph name={p.toLowerCase() as IconName} size={38} /></div>
        })}
        <div style={{ position: 'absolute', left: 70, top: 128, display: 'flex', flexDirection: 'column', color: '#FFFFFF' }}>
          <Logo size={92} />
          <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', fontFamily: 'Outfit', fontSize: 92, lineHeight: 1.02 }}>
            <div>Birth Chart</div>
            <div>Library</div>
          </div>
          <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', fontSize: 34, lineHeight: 1.3, color: '#E9EBFF' }}>
            <div>Real people&apos;s charts, read plainly.</div>
            <div>Then yours.</div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200, height: 630,
      fonts: [
        { name: 'Outfit', data: await outfit, weight: 700, style: 'normal' },
        { name: 'Figtree', data: await figtree, weight: 400, style: 'normal' },
      ],
    }
  )
}
