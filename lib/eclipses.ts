// Eclipses, checked against NASA's eclipse tables (https://eclipse.gsfc.nasa.gov/, SEdecade2021 and
// LEdecade2021). Dates are UT. The ephemeris finds new and full moons; this list says which of them
// are eclipses and what kind, because near-node math alone can't tell a partial from a miss.
// 2026 and Feb 2027 checked 12/7 by the season-post fact check; Jul to Aug 2027 from BLOG-2027-PLAN.md
// (NASA). EXTEND from NASA before 2028: the sky page shows no eclipse for dates past the list.
export interface Eclipse { date: string; kind: string }

export const ECLIPSES: Eclipse[] = [
  { date: '2026-02-17', kind: 'Annular solar eclipse' },
  { date: '2026-03-03', kind: 'Total lunar eclipse' },
  { date: '2026-08-12', kind: 'Total solar eclipse' },
  { date: '2026-08-28', kind: 'Partial lunar eclipse' },
  { date: '2027-02-06', kind: 'Annular solar eclipse' },
  { date: '2027-02-20', kind: 'Penumbral lunar eclipse' },
  { date: '2027-07-18', kind: 'Penumbral lunar eclipse' },
  { date: '2027-08-02', kind: 'Total solar eclipse' },
  { date: '2027-08-17', kind: 'Penumbral lunar eclipse' },
]
export const ECLIPSES_CHECKED_THROUGH = '2027-12-31'

// The eclipse on a lunation's UT date, allowing a day either side for time zones.
export function eclipseNear(t: Date): Eclipse | null {
  return ECLIPSES.find(e => Math.abs(Date.parse(e.date + 'T12:00:00Z') - t.getTime()) < 36 * 3600e3) ?? null
}
