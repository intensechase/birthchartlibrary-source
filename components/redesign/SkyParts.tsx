import { SIGN_NAMES } from '@/lib/redesign/astro'
import { DARK, GRAY, f, slice } from '@/lib/timing-sky'

// Pieces the ring pictures of lessons 37, 42, and 44 share.
export function Glyph({ id, x, y, s, color }: { id: string; x: number; y: number; s: number; color: string }) {
  return <svg x={f(x - s / 2)} y={f(y - s / 2)} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${id.toLowerCase()}`} /></svg>
}
export function Coin({ id, at: [x, y], r = 18, color }: { id: string; at: [number, number]; r?: number; color: string }) {
  return <><circle cx={x} cy={y} r={r} fill={color} /><Glyph id={id} x={x} y={y} s={r * 1.35} color={DARK} /></>
}
/** The ring of twelve signs; one may be lit, or two. */
export function SignBand({ pt, lit, also, color, size = 19 }: { pt: (lon: number, r: number) => [number, number]; lit?: number; also?: number; color?: string; size?: number }) {
  return (
    <>
      <circle cx={180} cy={180} r={178} fill="#252C58" /><circle cx={180} cy={180} r={146} fill="#141935" />
      {[lit, also].map(s => s === undefined ? null : <path key={s} d={slice(pt, s * 30, s * 30 + 30, 146, 178)} fill={color} />)}
      {SIGN_NAMES.map((name, s) => {
        const [x, y] = pt(s * 30 + 15, 162)
        return <g key={name}><path d={`M${pt(s * 30, 146).join(' ')}L${pt(s * 30, 178).join(' ')}`} stroke="#0F1328" strokeWidth={2} /><Glyph id={name} x={x} y={y} s={s === lit || s === also ? 23 : size} color={s === lit || s === also ? DARK : GRAY} /></g>
      })}
    </>
  )
}
