// Draws the Celebrity twins share card (design C, owner 12/1) as a 1080 x 1080 PNG in the
// reader's browser. Browser only: canvas, Path2D, document.fonts. Nothing leaves the device.
// Layout mirrors the approved canvas https://claude.ai/artifact/8wVmx3Qq7kxMtJqCW4EWSm.
import { ICONS, type IconName } from '@/lib/icons/paths'
import type { TwinsCard, Role } from './twins-card'
import { alsoLine } from './twins-card'

const S = 1080
const C = {
  sky: '#0F1328', dome: '#1F2650', rule: '#2E3663', fg: '#EEF0FA', sub: '#A3AACB', dim: '#C9CEE6',
  link: '#C3CBFF', dash: '#6A73A6', ink: '#12162E',
}
const ELEMENT: Record<string, string> = {
  Aries: '#FF8A65', Leo: '#FF8A65', Sagittarius: '#FF8A65',
  Taurus: '#8FCB8F', Virgo: '#8FCB8F', Capricorn: '#8FCB8F',
  Gemini: '#F2D16B', Libra: '#F2D16B', Aquarius: '#F2D16B',
  Cancer: '#5FA8F0', Scorpio: '#5FA8F0', Pisces: '#5FA8F0',
}
const ROLE_ICON: Record<Role, IconName> = { Sun: 'sun', Moon: 'moon', Rising: 'ascendant' }
const STARS: [number, number, number, number][] = [
  [122, 812, 2, 0.7], [320, 884, 1.5, 0.5], [474, 800, 2.5, 0.8], [642, 860, 1.5, 0.45],
  [904, 806, 2, 0.65], [982, 896, 1.5, 0.4], [216, 916, 1.5, 0.4],
]
// Disc centers sit on the dome's rim (circle center 540,1430, radius 900). Owner 12/1: horizon
// moved 60px down from the board so the card isn't top-heavy.
const SPOTS: Record<number, [number, number][]> = {
  1: [[540, 530]], 2: [[360, 548], [720, 548]], 3: [[250, 578], [540, 530], [830, 578]],
}
const LOGO: [number, number, string][] = [
  [4.4, 24, '#FF8A65'], [7.03, 33.8, '#8FCB8F'], [14.2, 40.97, '#F2D16B'], [24, 43.6, '#5FA8F0'],
  [33.8, 40.97, '#FF8A65'], [40.97, 33.8, '#8FCB8F'], [43.6, 24, '#F2D16B'], [40.97, 14.2, '#5FA8F0'],
  [33.8, 7.03, '#FF8A65'], [24, 4.4, '#8FCB8F'], [14.2, 7.03, '#F2D16B'], [7.03, 14.2, '#5FA8F0'],
]

/** The page's own font stacks (next/font gives them generated names). */
function fontStacks() {
  const css = getComputedStyle(document.documentElement)
  const pick = (v: string, fb: string) => (css.getPropertyValue(v).trim() || fb)
  return { head: pick('--font-heading', 'Outfit, sans-serif'), body: pick('--font-body', 'Figtree, sans-serif') }
}

function icon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number, color: string, width: number) {
  const def = ICONS[name] as { d: string; fill?: string }
  ctx.save()
  ctx.translate(x, y); ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(def.d))
  if (def.fill) { ctx.fillStyle = color; ctx.fill(new Path2D(def.fill)) }
  ctx.restore()
}

/** Largest font size from `max` down to `min` that fits `width`. */
function fit(ctx: CanvasRenderingContext2D, text: string, font: (px: number) => string, max: number, min: number, width: number) {
  let px = max
  for (; px > min; px -= 2) { ctx.font = font(px); if (ctx.measureText(text).width <= width) break }
  ctx.font = font(px)
  return px
}

export async function drawTwinsCard(card: TwinsCard): Promise<Blob> {
  const { head, body } = fontStacks()
  await Promise.all([
    document.fonts.load(`700 116px ${head}`), document.fonts.load(`400 40px ${body}`), document.fonts.load(`500 27px ${body}`),
  ]).catch(() => {})
  await document.fonts.ready

  const cv = document.createElement('canvas')
  cv.width = S; cv.height = S
  const ctx = cv.getContext('2d')!
  ctx.textBaseline = 'top'

  // Sky, dome, stars
  ctx.fillStyle = C.sky; ctx.fillRect(0, 0, S, S)
  ctx.beginPath(); ctx.arc(540, 1430, 902, 0, Math.PI * 2); ctx.fillStyle = C.rule; ctx.fill()
  ctx.beginPath(); ctx.arc(540, 1430, 900, 0, Math.PI * 2); ctx.fillStyle = C.dome; ctx.fill()
  for (const [x, y, r, a] of STARS) { ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = C.fg; ctx.fill() }
  ctx.globalAlpha = 1

  // Words at the top
  const W = S - 192
  ctx.fillStyle = C.sub; ctx.font = `400 40px ${body}`
  ctx.fillText(card.lead, 96, 88)
  ctx.fillStyle = C.fg
  const nameFont = (px: number) => `700 ${px}px ${head}`
  const namePx = fit(ctx, card.top, nameFont, 116, 72, W)
  let alsoY = 284
  if (ctx.measureText(card.top).width <= W) {
    ctx.fillText(card.top, 96, 142 + (116 - namePx) / 2)
  } else {
    // Too long for one line even at 72px: two lines, split at the space that best balances them.
    const words = card.top.split(' ')
    let best: [string, string] = [card.top, '']
    let bestW = Infinity
    ctx.font = nameFont(100)
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ')
      const w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width)
      if (w < bestW) { bestW = w; best = [a, b] }
    }
    const longer = ctx.measureText(best[0]).width >= ctx.measureText(best[1]).width ? best[0] : best[1]
    const px = fit(ctx, longer, nameFont, 96, 40, W)
    ctx.fillText(best[0], 96, 142)
    ctx.fillText(best[1], 96, 142 + px * 1.05)
    alsoY = 142 + px * 2.1 + 14
  }
  const also = alsoLine(card.also)
  if (also) { fit(ctx, also, px => `400 ${px}px ${body}`, 38, 24, W); ctx.fillText(also, 96, alsoY) }

  // Discs on the horizon
  const spots = SPOTS[card.discs.length] ?? SPOTS[3]
  card.discs.forEach((d, i) => {
    const [cx, cy] = spots[i]
    ctx.beginPath(); ctx.arc(cx, cy, 85, 0, Math.PI * 2); ctx.fillStyle = C.sky; ctx.fill()
    ctx.beginPath(); ctx.arc(cx, cy, d.shared ? 75 : 73, 0, Math.PI * 2)
    if (d.shared) { ctx.fillStyle = ELEMENT[d.sign] ?? C.sub; ctx.fill() }
    else { ctx.fillStyle = C.dome; ctx.fill(); ctx.setLineDash([10, 8]); ctx.lineWidth = 2; ctx.strokeStyle = C.dash; ctx.stroke(); ctx.setLineDash([]) }
    const glyph = d.sign.toLowerCase() as IconName
    if (glyph in ICONS) icon(ctx, glyph, cx - 42, cy - 42, 84, d.shared ? C.ink : C.sub, 1.9)

    ctx.textAlign = 'center'
    ctx.fillStyle = d.shared ? C.fg : C.dim; ctx.font = `700 38px ${head}`
    ctx.fillText(d.sign, cx, cy + 93)
    // Unshared: first person, since the reader is the one posting it (owner 12/1).
    const label = d.shared ? d.role : `My own ${d.role === 'Rising' ? 'rising' : d.role}`
    ctx.font = `400 27px ${body}`
    const tw = ctx.measureText(label).width, iw = 26, gap = 10, start = cx - (iw + gap + tw) / 2
    icon(ctx, ROLE_ICON[d.role], start, cy + 150, iw, C.sub, 2)
    ctx.textAlign = 'left'; ctx.fillStyle = C.sub
    ctx.fillText(label, start + iw + gap, cy + 149)
  })

  // Footer: logo, name, link
  ctx.save(); ctx.translate(96, 948); ctx.scale(60 / 48, 60 / 48)
  for (const [x, y, col] of LOGO) { ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill() }
  ctx.beginPath(); ctx.arc(24, 24, 10.5, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#E6E9F5'; ctx.stroke()
  ctx.beginPath(); ctx.arc(24, 24, 4.6, 0, Math.PI * 2); ctx.fillStyle = '#F4BE3C'; ctx.fill()
  ctx.restore()
  ctx.textBaseline = 'middle'
  ctx.fillStyle = C.fg; ctx.font = `700 34px ${head}`; ctx.fillText('Birth Chart Library', 174, 978)
  ctx.textAlign = 'right'; ctx.fillStyle = C.link; ctx.font = `400 28px ${body}`
  ctx.fillText('birthchartlibrary.com/celebrity-match', 984, 978)

  return new Promise((ok, fail) => cv.toBlob(b => (b ? ok(b) : fail(new Error('toBlob failed'))), 'image/png'))
}
