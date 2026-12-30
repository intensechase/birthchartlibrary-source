import { DISC, SIGN_NAMES } from '@/lib/redesign/astro'

// Lesson 25, "The outer planets" (owner 12/30): every day Uranus, Neptune, and Pluto changed sign, 1900 to 2060, from the
// site's own engine. They back out and come in again, so one sign can have two or three entries. The test checks these with the engine.
export type Outer = 'URANUS' | 'NEPTUNE' | 'PLUTO'
export const OUTER: Outer[] = ['URANUS', 'NEPTUNE', 'PLUTO']
const CHANGES: Record<Outer, [string, number][]> = {
  URANUS: [['1900-01-01', 8], ['1904-12-20', 9], ['1912-01-30', 10], ['1912-09-04', 9], ['1912-11-12', 10], ['1919-04-01', 11], ['1919-08-16', 10], ['1920-01-22', 11], ['1927-03-31', 0], ['1927-11-04', 11], ['1928-01-13', 0], ['1934-06-06', 1], ['1934-10-10', 0], ['1935-03-28', 1], ['1941-08-07', 2], ['1941-10-05', 1], ['1942-05-15', 2], ['1948-08-30', 3], ['1948-11-12', 2], ['1949-06-10', 3], ['1955-08-24', 4], ['1956-01-28', 3], ['1956-06-10', 4], ['1961-11-01', 5], ['1962-01-10', 4], ['1962-08-10', 5], ['1968-09-28', 6], ['1969-05-20', 5], ['1969-06-24', 6], ['1974-11-21', 7], ['1975-05-01', 6], ['1975-09-08', 7], ['1981-02-17', 8], ['1981-03-20', 7], ['1981-11-16', 8], ['1988-02-15', 9], ['1988-05-27', 8], ['1988-12-02', 9], ['1995-04-01', 10], ['1995-06-09', 9], ['1996-01-12', 10], ['2003-03-10', 11], ['2003-09-15', 10], ['2003-12-30', 11], ['2010-05-28', 0], ['2010-08-14', 11], ['2011-03-12', 0], ['2018-05-15', 1], ['2018-11-06', 0], ['2019-03-06', 1], ['2025-07-07', 2], ['2025-11-08', 1], ['2026-04-26', 2], ['2032-08-03', 3], ['2032-12-12', 2], ['2033-05-22', 3], ['2039-08-06', 4], ['2040-02-25', 3], ['2040-05-15', 4], ['2045-10-06', 5], ['2046-02-08', 4], ['2046-07-22', 5], ['2051-12-08', 6], ['2052-02-01', 5], ['2052-09-11', 6], ['2058-11-03', 7], ['2059-06-01', 6], ['2059-08-11', 7]],
  NEPTUNE: [['1900-01-01', 2], ['1901-07-20', 3], ['1901-12-25', 2], ['1902-05-21', 3], ['1914-09-23', 4], ['1914-12-14', 3], ['1915-07-19', 4], ['1916-03-19', 3], ['1916-05-02', 4], ['1928-09-21', 5], ['1929-02-19', 4], ['1929-07-24', 5], ['1942-10-03', 6], ['1943-04-17', 5], ['1943-08-02', 6], ['1955-12-24', 7], ['1956-03-12', 6], ['1956-10-19', 7], ['1957-06-15', 6], ['1957-08-06', 7], ['1970-01-04', 8], ['1970-05-03', 7], ['1970-11-06', 8], ['1984-01-19', 9], ['1984-06-23', 8], ['1984-11-21', 9], ['1998-01-29', 10], ['1998-08-23', 9], ['1998-11-28', 10], ['2011-04-04', 11], ['2011-08-05', 10], ['2012-02-03', 11], ['2025-03-30', 0], ['2025-10-22', 11], ['2026-01-26', 0], ['2038-05-22', 1], ['2038-10-21', 0], ['2039-03-23', 1], ['2051-07-16', 2], ['2051-10-22', 1], ['2052-05-12', 2]],
  PLUTO: [['1900-01-01', 2], ['1912-09-10', 3], ['1912-10-20', 2], ['1913-07-09', 3], ['1913-12-28', 2], ['1914-05-26', 3], ['1937-10-07', 4], ['1937-11-25', 3], ['1938-08-03', 4], ['1939-02-07', 3], ['1939-06-14', 4], ['1956-10-20', 5], ['1957-01-15', 4], ['1957-08-19', 5], ['1958-04-11', 4], ['1958-06-10', 5], ['1971-10-05', 6], ['1972-04-17', 5], ['1972-07-30', 6], ['1983-11-05', 7], ['1984-05-18', 6], ['1984-08-28', 7], ['1995-01-17', 8], ['1995-04-21', 7], ['1995-11-10', 8], ['2008-01-26', 9], ['2008-06-14', 8], ['2008-11-27', 9], ['2023-03-23', 10], ['2023-06-11', 9], ['2024-01-21', 10], ['2024-09-02', 9], ['2024-11-19', 10], ['2043-03-09', 11], ['2043-09-01', 10], ['2044-01-19', 11]],
}
export interface Stay { from: number; to: number; sign: number }
export const STAYS = Object.fromEntries(OUTER.map(p => [p, CHANGES[p].map(([d, sign], i) => (
  { from: Date.parse(d), to: Date.parse(CHANGES[p][i + 1]?.[0] ?? '2060-01-01'), sign }))])) as Record<Outer, Stay[]>

/** Where all three were on a day, and the stretch of time around it when none of them changed sign. */
export function sharedSigns(ms: number) {
  const now = OUTER.map(p => STAYS[p].find(s => s.from <= ms && ms < s.to)!)
  return { now, from: Math.max(...now.map(s => s.from)), to: Math.min(...now.map(s => s.to)) }
}
/** The planets that change sign during a calendar month (UTC). */
export function changing(year: number, month: number): Outer[] {
  const a = Date.UTC(year, month, 1), b = Date.UTC(year, month + 1, 1)
  return OUTER.filter(p => STAYS[p].some(s => s.from >= a && s.from < b))
}

// The still under "When one touches your own planets": same Pluto sign, months apart. Noon in New York, from the engine.
export const PLUTO_PAIR = [
  { born: 'May 16, 1975', sun: 55.21, pluto: 186.74, say: 'Pluto in Libra, far from the Sun' },
  { born: 'October 1, 1975', sun: 187.89, pluto: 189.08, say: 'Pluto in Libra, right beside the Sun' },
]
const f = (n: number) => Math.round(n * 10) / 10
const at = (lon: number, r: number) => [f(100 + Math.cos(lon * Math.PI / 180) * r), f(100 - Math.sin(lon * Math.PI / 180) * r)]
const icon = (id: string, [x, y]: number[], size: number, color: string) =>
  `<svg x="${f(x - size / 2)}" y="${f(y - size / 2)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id}"></use></svg>`
export function plutoPair(): string {
  return `<figure class="fatwo orpair"><div class="dstiles">${PLUTO_PAIR.map(({ born, sun, pluto, say }) => {
    const close = Math.abs(((sun - pluto + 540) % 360) - 180) < 10
    const ring = SIGN_NAMES.map((s, i) => `<path d="M${at(i * 30, 72).join(' ')}L${at(i * 30, 98).join(' ')}" stroke="#4A5490"/>${icon(s.toLowerCase(), at(i * 30 + 15, 85), 15, '#A3AACB')}`).join('')
    const body = (id: string, lon: number, r: number) => {
      const [x, y] = at(lon, r)
      return `<circle cx="${x}" cy="${y}" r="13" fill="${DISC[id]}"/>${icon(id.toLowerCase(), [x, y], 18, '#12162E')}${close ? `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="#EEF0FA" stroke-width="2"/>` : ''}`
    }
    return `<div class="dstile"><svg viewBox="0 0 200 200" role="img" aria-label="Born ${born}: ${say}"><circle cx="100" cy="100" r="98" fill="#252C58"/><circle cx="100" cy="100" r="72" fill="#141935"/>${ring}${body('PLUTO', pluto, close ? 28 : 50)}${body('SUN', sun, close ? 62 : 50)}</svg><b>Born ${born}</b><small>${say}</small></div>`
  }).join('')}</div></figure>`
}
