import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'
import { topicCard, type CardDisc, type TopicCard } from '@/lib/share/topic-card'
import { ICONS } from '@/lib/icons/paths'

export const config = { runtime: 'edge' }

// Link-preview card for learning pages, in the house look (docs/guide/9-share-images.md): night sky,
// the dome, the page's discs on the horizon, logo footer. 1200 x 630, the size link previews use.
//
// Guide rule 1: the URL names a page (?k=sign/leo), never the words. topicCard() looks the words up,
// so nobody can make a Birth Chart Library image that says anything. ?n= is digits only (the glossary
// count). Old links with ?title= get the plain branded card.

const W = 1200
const H = 630
const HORIZON = 400 // the dome's top edge, where the discs sit
const R = 1000 // dome radius
const SKY = '#0F1328'
const DOME = '#1F2650'
const RIM = '#2E3663'
const TEXT = '#EEF0FA'
const SUB = '#A3AACB'
const INK = '#12162E'

const outfit = fetch(new URL('../../../assets/og/outfit-700.ttf', import.meta.url)).then(r => r.arrayBuffer())
const figtree = fetch(new URL('../../../assets/og/figtree-400.ttf', import.meta.url)).then(r => r.arrayBuffer())

const PLAIN: TopicCard = {
  label: 'Birth Chart Library', title: 'Birth Chart Library', subtitle: 'Free birth charts, read plainly',
  discs: [{ color: '#F4C04E', icon: 'sun' }, { color: '#D4DCEB', icon: 'moon' }, { color: '#C3CBFF', icon: 'ascendant' }],
}

// Same card, same stars: a small hash of the key places them.
function stars(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296)
  return Array.from({ length: 7 }, (_, i) => ({ x: 70 + (i * 1060) / 7 + rnd() * 110, y: HORIZON + 150 + rnd() * 70, r: 1.5 + rnd(), o: 0.4 + rnd() * 0.4 }))
}

// Line breaks are made here, not by the renderer: it draws a word with its kerning but places the next
// word by the unkerned width, so "Year of" showed a wide gap after a kerned "Ye". Words inside a line are
// joined with no-break spaces, which keeps the line one piece. Greedy, by character count.
function lines(text: string, max: number): string[] {
  if (!text) return []
  const out: string[] = []
  for (const w of text.split(' ')) {
    const last = out[out.length - 1]
    if (last !== undefined && last.length + 1 + w.length <= max) out[out.length - 1] = `${last} ${w}`
    else out.push(w)
  }
  return out.map(l => l.replace(/ /g, '\u00A0'))
}

// Height of the horizon at x (the dome is a circle centred under the card).
const horizonAt = (x: number) => HORIZON + R - Math.sqrt(R * R - (x - W / 2) ** 2)

function Glyph({ name, size }: { name: keyof typeof ICONS; size: number }) {
  const def = ICONS[name] as { d: string; fill?: string; scale?: number }
  const t = def.scale ? (12 * (1 - def.scale)).toFixed(3) : null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <g transform={t ? `translate(${t} ${t}) scale(${def.scale})` : undefined}>
        <path d={def.d} />
        {def.fill ? <path d={def.fill} fill={INK} stroke="none" /> : null}
      </g>
    </svg>
  )
}

function Disc({ d, x, y, size }: { d: CardDisc; x: number; y: number; size: number }) {
  const ring = Math.round(size / 15)
  return (
    <div style={{
      position: 'absolute', left: x - size / 2 - ring, top: y - size / 2 - ring, width: size + ring * 2, height: size + ring * 2,
      borderRadius: 9999, background: SKY, display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{
        width: size, height: size, borderRadius: 9999, background: d.color, display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: d.star ? '2px solid #6A73A6' : 'none',
      }}>
        {d.star ? (
          <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24"><path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill="#F4BE3C" /></svg>
        ) : d.icon ? (
          <Glyph name={d.icon} size={Math.round(size * 0.56)} />
        ) : (
          <span style={{ fontFamily: 'Outfit', fontSize: Math.round(size * 0.46), color: INK }}>{d.text}</span>
        )}
      </div>
    </div>
  )
}

// The 12 signs along the horizon, for the index pages.
const RING: CardDisc[] = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
  .map((s, i) => ({ color: ['#FF8A65', '#8FCB8F', '#F2D16B', '#5FA8F0'][i % 4], icon: s.toLowerCase() as keyof typeof ICONS }))

function discSpots(card: TopicCard) {
  if (card.ring) return RING.map((d, i) => { const x = 160 + (i * 880) / 11; return { d, x, y: horizonAt(x), size: 62 } })
  const n = card.discs.length
  const xs = n === 1 ? [600] : n === 2 ? [510, 690] : [420, 600, 780]
  return card.discs.map((d, i) => ({ d, x: xs[i], y: horizonAt(xs[i]) - (n === 3 && i === 1 ? 18 : 0), size: 130 }))
}

function Logo() {
  const dots = [[4.5, 24, '#FF8A65'], [7.11, 33.75, '#8FCB8F'], [14.25, 40.89, '#F2D16B'], [24, 43.5, '#5FA8F0'], [33.75, 40.89, '#FF8A65'], [40.89, 33.75, '#8FCB8F'],
    [43.5, 24, '#F2D16B'], [40.89, 14.25, '#5FA8F0'], [33.75, 7.11, '#FF8A65'], [24, 4.5, '#8FCB8F'], [14.25, 7.11, '#F2D16B'], [7.11, 14.25, '#5FA8F0']] as const
  return (
    <svg width={52} height={52} viewBox="0 0 48 48">
      {dots.map(([cx, cy, c], i) => <circle key={i} cx={cx} cy={cy} r={2.6} fill={c} />)}
      <circle cx={24} cy={24} r={11.5} fill="none" stroke="#E6E9F5" strokeWidth={2.6} />
      <circle cx={24} cy={24} r={4.8} fill="#F4BE3C" />
    </svg>
  )
}

export default async function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const key = (searchParams.get('k') ?? '').slice(0, 80)
  const card = (key && topicCard(key, searchParams.get('n'))) || PLAIN
  // Big title, shrinking for long ones; past one line at 60 px it breaks into two (longest today: a
  // 48-character love article title). Outfit bold runs about 0.55 em per character.
  const one = Math.floor(1040 / (card.title.length * 0.55))
  const titleLines = lines(card.title, one >= 60 ? 999 : Math.ceil(card.title.length / 2) + 4)
  // Two lines: capped at 60 px so the subtitle keeps clear of the discs.
  const titleSize = Math.max(52, Math.min(titleLines.length > 1 ? 60 : 84, Math.floor(1040 / (Math.max(...titleLines.map(l => l.length)) * 0.55))))
  const subLines = lines(card.subtitle, 60) // Figtree 30 px: about 60 characters to a 960 px line

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', position: 'relative', background: SKY, fontFamily: 'Figtree' }}>
        {/* the dome */}
        <div style={{ position: 'absolute', left: W / 2 - R, top: HORIZON, width: R * 2, height: R * 2, borderRadius: 9999, background: DOME, border: `2px solid ${RIM}` }} />
        {stars(key || 'plain').map((s, i) => (
          <div key={i} style={{ position: 'absolute', left: s.x, top: s.y, width: s.r * 2, height: s.r * 2, borderRadius: 9999, background: TEXT, opacity: s.o }} />
        ))}

        {/* words, above the horizon */}
        <div style={{ position: 'absolute', left: 80, top: 44, width: W - 160, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ fontSize: 28, color: SUB }}>{card.label}</div>
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'Outfit', fontSize: titleSize, lineHeight: 1.05, color: TEXT }}>
            {titleLines.map((l, i) => <div key={i}>{l}</div>)}
          </div>
          {subLines.length ? (
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 30, lineHeight: 1.2, color: SUB }}>
              {subLines.map((l, i) => <div key={i}>{l}</div>)}
            </div>
          ) : null}
        </div>

        {discSpots(card).map((s, i) => <Disc key={i} d={s.d} x={s.x} y={s.y} size={s.size} />)}

        {/* footer, on the dome */}
        <div style={{ position: 'absolute', left: 96, right: 96, top: 548, height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Logo />
            <span style={{ fontFamily: 'Outfit', fontSize: 30, color: TEXT }}>Birth Chart Library</span>
          </div>
          <span style={{ fontSize: 26, color: '#C3CBFF' }}>birthchartlibrary.com</span>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: 'Outfit', data: await outfit, weight: 700, style: 'normal' },
        { name: 'Figtree', data: await figtree, weight: 400, style: 'normal' },
      ],
    }
  )
}
