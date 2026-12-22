// The house look for every share image (docs/guide/9-share-images.md): night sky, the dome, discs on
// the horizon, logo footer. Shared by the /api/og/* routes; each passes a layout (wide link preview
// or the 1080 square) and what to say. Words must come from the site's own data, never the URL.
import type { ReactElement } from 'react'
import { ICONS, type IconName } from '@/lib/icons/paths'
import type { Card, CardDisc } from './og-card-data'
export * from './og-card-data'


export type Layout = {
  W: number; H: number; horizon: number; R: number; textTop: number; textWidth: number
  label: number; titleMax: number; titleTwoMax: number; titleMin: number; sub: number; subChars: number
  disc: number; ringDisc: number; caption: number; role: number
  footerTop: number; logo: number; footName: number; footLink: number; side: number
}
export const WIDE: Layout = {
  W: 1200, H: 630, horizon: 400, R: 1000, textTop: 44, textWidth: 1040,
  label: 28, titleMax: 84, titleTwoMax: 60, titleMin: 52, sub: 30, subChars: 60,
  disc: 130, ringDisc: 62, caption: 26, role: 20,
  footerTop: 548, logo: 52, footName: 30, footLink: 26, side: 96,
}
// Guide 9's square: dome centre (540, 1430), radius 900, so the horizon is at 530; 150 px discs.
export const SQUARE: Layout = {
  W: 1080, H: 1080, horizon: 530, R: 900, textTop: 96, textWidth: 888,
  label: 40, titleMax: 116, titleTwoMax: 84, titleMin: 64, sub: 38, subChars: 44,
  disc: 150, ringDisc: 66, caption: 38, role: 27,
  footerTop: 948, logo: 60, footName: 34, footLink: 28, side: 96,
}

const SKY = '#0F1328'
const DOME = '#1F2650'
const RIM = '#2E3663'
const TEXT = '#EEF0FA'
const SUB = '#A3AACB'
const INK = '#12162E'



// Line breaks are made here, not by the renderer: it draws a word with its kerning but places the next
// word by the unkerned width, so "Year of" showed a wide gap after a kerned "Ye". Words inside a line are
// joined with no-break spaces, which keeps each line one piece. Greedy, by character count.
export function lines(text: string, max: number): string[] {
  if (!text) return []
  const out: string[] = []
  for (const w of text.split(' ')) {
    const last = out[out.length - 1]
    if (last !== undefined && last.length + 1 + w.length <= max) out[out.length - 1] = `${last} ${w}`
    else out.push(w)
  }
  return out.map(l => l.replace(/ /g, ' '))
}

// Same card, same stars: a small hash of the seed places them.
function stars(seed: string, L: Layout) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296)
  const band = L.footerTop - L.horizon - 160
  return Array.from({ length: 7 }, (_, i) => ({ x: 70 + (i * (L.W - 140)) / 7 + rnd() * 110, y: L.horizon + 140 + rnd() * band, r: 1.5 + rnd(), o: 0.4 + rnd() * 0.4 }))
}

export function Glyph({ name, size }: { name: IconName; size: number }) {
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

function Disc({ d, x, y, size, L }: { d: CardDisc; x: number; y: number; size: number; L: Layout }) {
  const ring = Math.round(size / 15)
  return (
    <div style={{ position: 'absolute', left: x - size / 2 - ring, top: y - size / 2 - ring, width: size + ring * 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: size + ring * 2, height: size + ring * 2, borderRadius: 9999, background: SKY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: size, height: size, borderRadius: 9999, background: d.color, display: 'flex', alignItems: 'center', justifyContent: 'center', border: d.star ? '2px solid #6A73A6' : 'none' }}>
          {d.star ? (
            <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24"><path d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z" fill="#F4BE3C" /></svg>
          ) : d.icon ? (
            <Glyph name={d.icon} size={Math.round(size * 0.56)} />
          ) : (
            <span style={{ fontFamily: 'Outfit', fontSize: Math.round(size * 0.46), color: INK }}>{d.text}</span>
          )}
        </div>
      </div>
      {d.caption ? <div style={{ marginTop: 6, fontFamily: 'Outfit', fontSize: L.caption, color: TEXT, whiteSpace: 'nowrap' }}>{d.caption}</div> : null}
      {d.role ? <div style={{ marginTop: 2, fontSize: L.role, color: SUB, whiteSpace: 'nowrap' }}>{d.role.replace(/ /g, ' ')}</div> : null}
    </div>
  )
}

const RING: CardDisc[] = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
  .map((s, i) => ({ color: ['#FF8A65', '#8FCB8F', '#F2D16B', '#5FA8F0'][i % 4], icon: s.toLowerCase() as IconName }))

export function Logo({ size }: { size: number }) {
  const dots = [[4.5, 24, '#FF8A65'], [7.11, 33.75, '#8FCB8F'], [14.25, 40.89, '#F2D16B'], [24, 43.5, '#5FA8F0'], [33.75, 40.89, '#FF8A65'], [40.89, 33.75, '#8FCB8F'],
    [43.5, 24, '#F2D16B'], [40.89, 14.25, '#5FA8F0'], [33.75, 7.11, '#FF8A65'], [24, 4.5, '#8FCB8F'], [14.25, 7.11, '#F2D16B'], [7.11, 14.25, '#5FA8F0']] as const
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      {dots.map(([cx, cy, c], i) => <circle key={i} cx={cx} cy={cy} r={2.6} fill={c} />)}
      <circle cx={24} cy={24} r={11.5} fill="none" stroke="#E6E9F5" strokeWidth={2.6} />
      <circle cx={24} cy={24} r={4.8} fill="#F4BE3C" />
    </svg>
  )
}

export function CardArt({ card, L, seed }: { card: Card; L: Layout; seed: string }): ReactElement {
  const horizonAt = (x: number) => L.horizon + L.R - Math.sqrt(L.R * L.R - (x - L.W / 2) ** 2)
  const width = L.textWidth
  // Title: as big as fits on one line; past the two-line point it breaks in two (smaller); a long
  // blog title with nothing on the horizon may take three. About 0.55 em per character (Outfit bold).
  const fit = (chars: number) => Math.floor(width / (chars * 0.55))
  const maxLines = card.discs.length || card.ring ? 2 : 3
  let titleLines = lines(card.title, 999)
  if (fit(card.title.length) < L.titleTwoMax) {
    const per = Math.ceil(card.title.length / maxLines) + 4
    titleLines = lines(card.title, Math.max(per, Math.ceil(card.title.length / 2) + 4 > per && maxLines === 2 ? Math.ceil(card.title.length / 2) + 4 : per))
  }
  const longest = Math.max(...titleLines.map(l => l.length))
  const titleSize = Math.max(L.titleMin, Math.min(titleLines.length > 1 ? L.titleTwoMax : L.titleMax, fit(longest)))
  const subLines = lines(card.subtitle, L.subChars)

  const spots = card.ring
    ? RING.map((d, i) => { const x = L.W / 2 - 440 * (L.W / 1200) + (i * 880 * (L.W / 1200)) / 11; return { d, x, y: horizonAt(x), size: L.ringDisc } })
    : (() => {
      const n = card.discs.length
      // Captioned discs (sign name, then "Sun" or a name) sit higher, so their words clear the footer.
      const lift = card.discs.some(d => d.role) ? L.caption + L.role + 18 : card.discs.some(d => d.caption) ? L.caption + 10 : 0
      const gap = L.disc * (card.discs.some(d => d.caption) ? 1.75 : 1.38)
      const xs = n === 1 ? [L.W / 2] : n === 2 ? [L.W / 2 - gap / 2, L.W / 2 + gap / 2] : [L.W / 2 - gap, L.W / 2, L.W / 2 + gap]
      return card.discs.map((d, i) => ({ d, x: xs[i], y: horizonAt(xs[i]) - lift - (n === 3 && i === 1 && !d.caption ? 18 : 0), size: L.disc }))
    })()

  return (
    <div style={{ width: L.W, height: L.H, display: 'flex', position: 'relative', background: SKY, fontFamily: 'Figtree' }}>
      <div style={{ position: 'absolute', left: L.W / 2 - L.R, top: L.horizon, width: L.R * 2, height: L.R * 2, borderRadius: 9999, background: DOME, border: `2px solid ${RIM}` }} />
      {stars(seed, L).map((s, i) => (
        <div key={i} style={{ position: 'absolute', left: s.x, top: s.y, width: s.r * 2, height: s.r * 2, borderRadius: 9999, background: TEXT, opacity: s.o }} />
      ))}

      <div style={{ position: 'absolute', left: (L.W - width) / 2, top: L.textTop, width, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ fontSize: L.label, color: SUB }}>{card.label.replace(/ /g, ' ')}</div>
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'Outfit', fontSize: titleSize, lineHeight: 1.05, color: TEXT }}>
          {titleLines.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        {subLines.length ? (
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: L.sub, lineHeight: 1.2, color: SUB }}>
            {subLines.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        ) : null}
      </div>

      {spots.map((s, i) => <Disc key={i} d={s.d} x={s.x} y={s.y} size={s.size} L={L} />)}

      <div style={{ position: 'absolute', left: L.side, right: L.side, top: L.footerTop, height: L.logo + 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Logo size={L.logo} />
          <span style={{ fontFamily: 'Outfit', fontSize: L.footName, color: TEXT }}>{'Birth Chart Library'}</span>
        </div>
        <span style={{ fontSize: L.footLink, color: '#C3CBFF' }}>birthchartlibrary.com</span>
      </div>
    </div>
  )
}
