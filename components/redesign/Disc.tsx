import Icon from '@/components/Icon'
import type { VDisc } from '@/lib/redesign/celeb-view'
import { MARK } from '@/lib/redesign/marks'

export { MARK }

// A filled round badge: planet, sign, house number or term (build list: feature
// discs only on big standalone discs).
export function Disc({ disc, size, iconSize }: { disc: VDisc; size: number; iconSize?: number }) {
  const g = iconSize ?? (size >= 48 ? 32 : 20)
  return (
    <span className="disc coin" style={{ width: size, height: size, ['--c' as string]: disc.color, fontSize: disc.house ? Math.round(size * 0.42) : size >= 48 ? 20 : 14 }} aria-hidden="true">
      {disc.mark ? <GroupMark m={disc.mark} size={g} color="rgb(var(--rd-dark))" sw={2.2} /> : disc.icon ? <Icon name={disc.icon} size={g} /> : disc.text}
    </span>
  )
}

// Element, mode and polarity marks (Icon and colour system board).
export function GroupMark({ m, size, color, sw = 1.9 }: { m: string; size: number; color: string; sw?: number }) {
  const x = MARK[m]
  if (!x) return null
  return (
    <svg className="ic" aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d={x[0]} />
      {x[1] ? <path d={x[1]} fill={color} stroke="none" /> : null}
    </svg>
  )
}
