// With no birth time a chart is drawn for noon, and only what was true from local
// midnight to midnight may be stated (owner 2026-11-24: "less is more, say the
// accurate thing"). This is where each body stood at both ends of the birth day.
import { SIGN_NAMES } from '@/lib/redesign/astro'

export interface Span { start: number; end: number; retroStart: boolean; retroEnd: boolean }
interface Body { planet: string; longitude: number; retrograde: boolean }

const norm = (lon: number) => ((lon % 360) + 360) % 360
export const signAt = (lon: number): string => SIGN_NAMES[Math.floor(norm(lon) / 30)]

export function spansOf(start: Body[], end: Body[]): Record<string, Span> {
  const out: Record<string, Span> = {}
  for (const a of start) {
    const z = end.find(p => p.planet === a.planet)
    if (z) out[a.planet] = { start: a.longitude, end: z.longitude, retroStart: a.retrograde, retroEnd: z.retrograde }
  }
  return out
}

export async function daySpans(date: string, lat: number, lng: number): Promise<Record<string, Span>> {
  const { buildChart } = await import('@/lib/swisseph/buildChart')
  const [a, z] = await Promise.all([buildChart(date, '00:00', lat, lng), buildChart(date, '23:59', lat, lng)])
  return spansOf(a.chartData.planets, z.chartData.planets)
}

// No coordinates: half a day of each body's fastest motion either side of noon.
const HALF_DAY: Record<string, number> = { SUN: 0.55, MOON: 7.7, MERCURY: 1.15, VENUS: 0.65, MARS: 0.42 }
export function roughSpans(noon: Body[]): Record<string, Span> {
  return Object.fromEntries(noon.map(p => {
    const m = HALF_DAY[p.planet] ?? 0.15
    return [p.planet, { start: norm(p.longitude - m), end: norm(p.longitude + m), retroStart: p.retrograde, retroEnd: p.retrograde }]
  }))
}

// The sign a body kept all day, or null if it changed.
export const signAllDay = (s: Span | undefined): string | null => (s && signAt(s.start) === signAt(s.end) ? signAt(s.start) : null)

// The whole degree it kept all day, or null.
export function degreeAllDay(s: Span | undefined): number | null {
  if (!s) return null
  return Math.floor(norm(s.start)) === Math.floor(norm(s.end)) ? Math.floor(norm(s.start) % 30) : null
}

const apart = (x: number, y: number) => { const d = Math.abs(norm(x) - norm(y)); return d > 180 ? 360 - d : d }

// In orb of the same aspect at both ends of the day. Two bodies pass through an
// orb once a day at most, so being inside it at both ends means inside it throughout.
export function aspectAllDay(a: Span, b: Span, angle: number, orb: number): boolean {
  return Math.abs(apart(a.start, b.start) - angle) <= orb && Math.abs(apart(a.end, b.end) - angle) <= orb
}
