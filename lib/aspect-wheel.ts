// The aspect wheel's rules (owner 12/22: a wheel people can try, better than the still pictures elsewhere).
// Orbs come from natalOrb, the same rule the charts use, so the wheel and a chart can't disagree.
import { ASPECTS, ASPECT_ORDER, natalOrb } from '@/lib/interpretations/aspects'

export const WHEEL_BODIES = ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN'] as const
export type WheelBody = (typeof WHEEL_BODIES)[number]

/** Degrees between two longitudes, 0 to 180. */
export const apart = (x: number, y: number) => { const d = Math.abs((((x - y) % 360) + 360) % 360); return d > 180 ? 360 - d : d }

/** The major aspect two bodies make at this distance, or null. */
export function aspectAt(sep: number, a: string, b: string): string | null {
  return ASPECT_ORDER.find(s => Math.abs(sep - ASPECTS[s].degree) <= natalOrb(s, a, b)) ?? null
}

// Seen from Earth, Mercury and Venus stay near the Sun. Greatest elongations: Mercury 28, Venus 47 (whole degrees);
// the two can be on opposite sides, so 28 + 47 between them, rounded up a degree each for safety.
const FARTHEST: Record<string, number> = { 'SUN|MERCURY': 28, 'SUN|VENUS': 47, 'MERCURY|VENUS': 76 }

/** The farthest these two can ever be apart in a real chart, or null when there is no limit. */
export const farthest = (a: string, b: string): number | null => FARTHEST[`${a}|${b}`] ?? FARTHEST[`${b}|${a}`] ?? null

/** Whether any real chart can hold this aspect between these two. */
export function possible(aspect: string, a: string, b: string): boolean {
  const max = farthest(a, b)
  return max === null || ASPECTS[aspect].degree - natalOrb(aspect, a, b) <= max
}

export const pairKey = (a: string, b: string, aspect: string) => {
  const [x, y] = [a, b].sort((m, n) => WHEEL_BODIES.indexOf(m as WheelBody) - WHEEL_BODIES.indexOf(n as WheelBody))
  return `${x}|${y}|${aspect}`
}

export interface WheelPeople { people: { name: string; slug: string; sign: string }[]; by: Record<string, number[]> }
