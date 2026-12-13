// Chart wheel geometry (DR-12, docs/site/2026-12-10-chart-wheel-plan.md). Pure functions, client-safe, tested in
// __tests__/lib/wheel-layout.test.ts. The wheel is the standard sign-aligned one: Rising at 9 o'clock, longitude
// running counterclockwise, the same angle rule as the sky dome (SkyDiagram's ang()).

const norm = (a: number) => ((a % 360) + 360) % 360

/** Screen angle in degrees (counterclockwise from 3 o'clock) for a longitude, with Rising at 9 o'clock. */
export const wheelAngle = (lon: number, asc: number) => norm(180 + lon - asc)

/**
 * Spreads crowded marks around a circle so none sit closer than `gap` degrees, keeping each group centred on
 * where its members really are (the tick at the true degree shows the real spot). Returns the shown angle for each
 * input, in the input's order. Groups that touch after spreading merge and re-centre, until nothing overlaps.
 */
export function spread(angles: number[], gap: number): number[] {
  const n = angles.length
  if (n < 2) return angles.map(norm)
  const g = Math.min(gap, 360 / n)
  const order = angles.map((a, i) => ({ a: norm(a), i })).sort((p, q) => p.a - q.a)
  // Cut the circle at its widest empty stretch, so no group straddles the cut.
  let cut = 0, widest = -1
  for (let k = 0; k < n; k++) {
    const next = k === n - 1 ? order[0].a + 360 : order[k + 1].a
    if (next - order[k].a > widest) { widest = next - order[k].a; cut = (k + 1) % n }
  }
  const seq = order.slice(cut).concat(order.slice(0, cut))
  const base = seq[0].a
  const want = seq.map(p => (p.a < base ? p.a + 360 : p.a)) // increasing, unwrapped
  // Each group: first index, size, and the centre of its members' true angles.
  let groups = want.map((a, k) => ({ first: k, size: 1, mean: a }))
  const placeOf = (gr: { size: number; mean: number }, j: number) => gr.mean - ((gr.size - 1) * g) / 2 + j * g
  for (let changed = true; changed;) {
    changed = false
    const merged: typeof groups = []
    for (const gr of groups) {
      const last = merged[merged.length - 1]
      if (last && placeOf(gr, 0) - placeOf(last, last.size - 1) < g - 1e-9) {
        const size = last.size + gr.size
        merged[merged.length - 1] = { first: last.first, size, mean: (last.mean * last.size + gr.mean * gr.size) / size }
        changed = true
      } else merged.push({ ...gr })
    }
    groups = merged
  }
  // No wrap-round merge: the cut sits in the widest empty stretch (at least 360/n degrees), and the wheel shows at
  // most 15 marks, so the groups either side of the cut can't reach each other.
  const out = new Array<number>(n)
  for (const gr of groups) for (let j = 0; j < gr.size; j++) out[seq[gr.first + j].i] = norm(placeOf(gr, j))
  return out
}

/** The site's natal orbs (lib/interpretations/aspects.ts natalOrb; owner decision 11/20), copied so the wheel does
 *  not pull the aspect texts into the browser. Keep the two in step. */
export function orbLimit(type: string, a: string, b: string): number {
  const base = type === 'sextile' ? 4 : 8
  return type !== 'sextile' && (a === 'SUN' || a === 'MOON' || b === 'SUN' || b === 'MOON') ? Math.max(base, 10) : base
}

export const HARD = new Set(['square', 'opposition'])

/** The "More points" set: South Node opposite the North Node, Part of Fortune by the site's rule (Lilly,
 *  Ascendant + Moon - Sun, day or night; lib/redesign/celeb-view.ts), and Lilith when the page has it. */
export function extraPoints(bodies: { id: string; lon: number }[], asc: number, lilith?: number | null): { id: string; lon: number }[] {
  const by = Object.fromEntries(bodies.map(b => [b.id, b.lon]))
  const out: { id: string; lon: number }[] = []
  if (by.NORTH_NODE != null) out.push({ id: 'SOUTH_NODE', lon: norm(by.NORTH_NODE + 180) })
  if (by.SUN != null && by.MOON != null) out.push({ id: 'FORTUNE', lon: norm(asc + norm(by.MOON - by.SUN)) })
  if (lilith != null) out.push({ id: 'LILITH', lon: norm(lilith) })
  return out
}

/** "12°07′" from a longitude: whole degrees and minutes within the sign, never rounded up into the next sign. */
export function degMin(lon: number): { deg: number; min: number } {
  const inSign = norm(lon) % 30
  const total = Math.floor(inSign * 60 + 1e-6)
  return { deg: Math.floor(total / 60), min: total % 60 }
}
