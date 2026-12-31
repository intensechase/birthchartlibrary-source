import { DISC } from '@/lib/redesign/astro'

// Lesson 22: Madonna's ten planets (born August 16, 1958, 7:05 a.m., Bay City, rated AA), scored by the article's own tally
// from the site's engine, 12/31 (_bcl-reference/mockups/dom22-find.ts madonna). Points in the order of RULES.
export const RULES = ['Rising', 'Angles', 'Home', 'Sun, Moon', 'Aspects'] as const
export const POINTS: [id: string, points: number[]][] = [
  ['SUN', [0, 0, 2, 1, 2]], ['MOON', [0, 3, 0, 0, 1]], ['MERCURY', [3, 3, 2, 1, 2]], ['VENUS', [0, 0, 0, 0, 2]], ['MARS', [0, 0, 0, 0, 2]],
  ['JUPITER', [0, 0, 0, 0, 2]], ['SATURN', [0, 0, 0, 0, 1]], ['URANUS', [0, 0, 0, 0, 1]], ['NEPTUNE', [0, 0, 0, 0, 3]], ['PLUTO', [0, 0, 0, 0, 2]],
]
/** A planet's points from rule `from` up to and including rule `to`. The first two rules need a birth time. */
export const total = (points: number[], to = 4, from = 0) => points.slice(from, to + 1).reduce((a, b) => a + b, 0)
/** One entry per point, bottom of the pile first: the rule it came from. */
export const blocks = (points: number[]) => points.flatMap((n, rule) => Array<number>(n).fill(rule))

const glyph = (id: string, x: number, y: number, s: number) =>
  `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id.toLowerCase()}"></use></svg>`
const coin = (id: string, x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${DISC[id]}"/>${glyph(id, x, y, r * 1.35)}`

const pile = (title: string, from: number, lead: string[], rows: number, label: string) => {
  const base = rows * 11 + 24
  return `<div><b>${title}</b><svg viewBox="0 0 340 ${base + 30}" role="img" aria-label="${label}">${POINTS.map(([id, p], c) => {
    const x = 17 + c * 34, n = total(p, 4, from), on = lead.includes(id)
    return Array.from({ length: n }, (_, i) => `<rect x="${x - 13}" y="${base - (i + 1) * 11}" width="26" height="9" rx="3" fill="${DISC[id]}"/>`).join('')
      + `<text x="${x}" y="${base - n * 11 - 6}" text-anchor="middle" font-size="${on ? 19 : 15}" font-weight="${on ? 700 : 400}" fill="${on ? DISC[id] : '#A3AACB'}">${n}</text>${coin(id, x, base + 16, 12.5)}`
  }).join('')}</svg></div>`
}
export const withAndWithout = () => `<figure class="ststrip dmtwo"><figcaption>Madonna\u2019s chart, scored with her birth time and without it.</figcaption>${
  pile('With a birth time: Mercury leads', 0, ['MERCURY'], 11, 'Mercury has 11 points and the Sun has 5')}${
  pile('Date only: Mercury and the Sun tie', 2, ['MERCURY', 'SUN'], 5, 'Mercury and the Sun have 5 points each')}</figure>`

// The article's invented example: Mercury 12, Saturn 5.
export const exampleTally = () => `<figure class="ststrip dmbars"><figcaption>Mercury and Saturn in this example, one block for each point.</figcaption><div>${
  ([['MERCURY', 12, 'Mercury'], ['SATURN', 5, 'Saturn']] as const).map(([id, n, name]) => `<p><b>${name}</b><b>${n}</b></p><svg viewBox="0 0 336 20" aria-hidden="true">${
    Array.from({ length: n }, (_, i) => `<rect x="${i * 28}" y="1" width="25" height="18" rx="5" fill="${DISC[id]}"/>`).join('')}</svg>`).join('')}</div></figure>`

export const fourAngles = () => `<figure class="ststrip dmfour"><figcaption>The four angles, with Saturn close to the Ascendant.</figcaption><div><svg viewBox="0 0 340 236" role="img" aria-label="Ascendant on the left, Midheaven at the top, Descendant on the right, IC at the bottom, and Saturn beside the Ascendant"><circle cx="170" cy="118" r="82" fill="#141935" stroke="#59639F" stroke-width="2"/><path d="M88 118H252M170 36V200" stroke="#9AA8FF" stroke-width="2"/>${
  coin('SATURN', 106, 134, 14)}<g font-size="15" fill="#E6E9F5"><text x="82" y="123" text-anchor="end">Ascendant</text><text x="258" y="123">Descendant</text><text x="170" y="26" text-anchor="middle">Midheaven</text><text x="170" y="222" text-anchor="middle">IC</text></g></svg></div></figure>`

export const manyOrNone = () => {
  const ends = [[24, 26], [136, 26], [24, 94], [136, 94]]
  const box = (name: string, lines: boolean) => `<div><b>${name}</b><svg viewBox="0 0 160 120" aria-hidden="true">${lines ? ends.map(([x, y]) => `<path d="M80 60L${x} ${y}" stroke="${DISC.MERCURY}" stroke-width="2.5"/>`).join('') : ''}${
    ends.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#59639F"/>`).join('')}${coin('MERCURY', 80, 60, 17)}</svg></div>`
  return `<figure class="ststrip dmties"><figcaption>Mercury with four close aspects, and with none.</figcaption>${box('Four', true)}${box('None', false)}</figure>`
}
