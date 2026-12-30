import { DISC } from '@/lib/redesign/astro'

// A planet's trips around the zodiac through a life, for the timing lessons (39 to 41; owner 12/30). Ages are the articles' own, rounded.
// `per` is how many checkpoints a lap has: 4 with the squares and oppositions, 2 with oppositions and returns, 1 with returns only. `gap` is the space between finished laps; `open` is the age it opens on (one lap if left out).
export interface Checkpoint { short: string; kind: string; age: string; where: string; name: string; text: string }
export interface Cycle { planet: string; icon: string; color: string; lap: number; per: number; gap: number; home: number; last: number; open?: number; lead: string; points: Checkpoint[]; link?: { href: string; label: string; note: string } }
export const HARD = '#e2685d'

export const SATURN: Cycle = {
  planet: 'Saturn', icon: 'saturn', color: DISC.SATURN, lap: 29.457, per: 4, gap: 11, home: 198, last: 90,
  lead: 'Saturn takes about 29 years to go around. Pick an age to see how far it is from where it was when you were born.',
  link: { href: '/calculators/saturn-return', label: 'Find my dates', note: 'All you need is your birth date.' },
  points: [
    { short: '7', kind: 'square', age: 'About age 7', where: 'a quarter of the way', name: 'First square', text: 'Saturn is 90 degrees ahead of where it was at your birth. Astrologers read this as a checkpoint.' },
    { short: '14 to 15', kind: 'opposite', age: 'Age 14 to 15', where: 'halfway around', name: 'First opposition', text: 'Saturn is straight across from where it was at your birth.' },
    { short: '22', kind: 'square', age: 'About age 22', where: 'three quarters', name: 'Second square', text: 'Saturn is 90 degrees short of home. This is the last checkpoint before it gets back.' },
    { short: '29.5', kind: 'return', age: 'About age 29.5', where: 'back home', name: 'First Saturn return', text: 'Saturn is back in the exact spot it held at your birth. One lap ends and the next one starts.' },
    { short: '36', kind: 'square', age: 'About age 36', where: 'a quarter of the way', name: 'A square again', text: 'The same checkpoint as age 7, one lap later.' },
    { short: '44', kind: 'opposite', age: 'About age 44', where: 'halfway around', name: 'Second opposition', text: 'Halfway through the second lap. This is the one people usually mean by the Saturn opposition.' },
    { short: '51', kind: 'square', age: 'About age 51', where: 'three quarters', name: 'A square again', text: 'The last checkpoint before the second return.' },
    { short: '59', kind: 'return', age: 'About age 59', where: 'back home', name: 'Second Saturn return', text: 'Home again, in the same sign and house. This time you\u2019re near 60, so the questions are different.' },
    { short: '66', kind: 'square', age: 'About age 66', where: 'a quarter of the way', name: 'A square again', text: 'The first checkpoint of the third lap.' },
    { short: '73', kind: 'opposite', age: 'In your early 70s', where: 'halfway around', name: 'Third opposition', text: 'Halfway through the third lap.' },
    { short: '81', kind: 'square', age: 'About age 81', where: 'three quarters', name: 'A square again', text: 'The last checkpoint before the third return.' },
    { short: '88', kind: 'return', age: 'Near age 88', where: 'back home', name: 'Third Saturn return', text: 'Some people live to see Saturn come home a third time.' },
  ],
}
// Lesson 41: only the oppositions and the returns between them, starting from the article's 10 Taurus.
const pick = (i: number, text: string, more: Partial<Checkpoint> = {}): Checkpoint => ({ ...SATURN.points[i], text, ...more })
export const OPPOSITION: Cycle = {
  ...SATURN, per: 2, home: 40, last: 80, open: SATURN.lap * 1.5,
  lead: 'Halfway through each lap, Saturn sits straight across from where it was when you were born. Pick an age to see it get there.',
  points: [
    pick(1, 'Saturn is straight across from its birth spot for the first time, halfway to the first return.'),
    pick(3, 'Saturn is back in its birth spot. The second lap starts here.'),
    pick(5, 'Across from its birth spot again. This is the one most people mean by the Saturn opposition.'),
    pick(7, 'Home a second time, about 15 years after the opposition at 44.'),
    pick(9, 'Across from its birth spot once more, halfway through the third lap.', { short: '73' }),
  ],
}
const WORD: Record<string, string> = { '1st': 'First', '2nd': 'Second', '3rd': 'Third', '4th': 'Fourth', '5th': 'Fifth', '6th': 'Sixth' }
const again = (age: string, nth: string, text: string): Checkpoint => ({ short: age, kind: nth.toLowerCase(), age: `About age ${age}`, where: 'back home', name: `${WORD[nth]} Jupiter return`, text })
export const JUPITER: Cycle = {
  planet: 'Jupiter', icon: 'jupiter', color: DISC.JUPITER, lap: 11.862, per: 1, gap: 9, home: 159, last: 75,
  lead: 'Jupiter takes about 12 years to go around. Pick an age to see it come back to where it was when you were born.',
  points: [
    again('12', '1st', 'Jupiter is back in the spot it held at your birth, near the start of adolescence.'),
    again('24', '2nd', 'This one comes in the years of first jobs and first moves.'),
    again('36', '3rd', 'A few years after the first Saturn return. Some astrologers call this the lighter of the two.'),
    again('48', '4th', 'The same trip again, with more years behind you.'),
    again('59', '5th', 'Each lap is a little under 12 years, so by now the return comes a year early. Saturn comes home around 59 too.'),
    again('71', '6th', 'Jupiter has been around the whole zodiac six times since you were born.'),
  ],
}
/** The checkpoint at an age (1 is the first), or 0 between them. */
export function pointAt(c: Cycle, age: number): number {
  const q = c.lap / c.per, i = Math.round(age / q)
  return i > 0 && i <= c.points.length && Math.abs(age - i * q) < 0.4 ? i : 0
}

// Stills, drawn as text so the article needs no script for them.
const f = (n: number) => Math.round(n * 10) / 10

// The article's 18 Libra: Saturn's degree in Libra every 20 days (over 30 is Scorpio), and the days it crossed 18. Tested against lib/saturn-return.ts.
export const LOOPS = [
  { born: 'October 11, 1952', from: Date.UTC(1981, 7, 1), pts: [5.6, 7.5, 9.7, 12.1, 14.5, 16.9, 19.0, 20.6, 21.8, 22.2, 22, 21.1, 19.8, 18.2, 16.9, 15.9, 15.5, 15.8, 16.7, 18.2, 20.1, 22.3, 24.7, 27.1, 29.4, 31.4, 33.0, 34.1], hits: [110.4, 263.1, 377.9], years: [['1982', 153], ['1983', 518]] as [string, number][], title: 'Three times', dates: 'November 1981, April and August 1982' },
  { born: 'November 19, 1981', from: Date.UTC(2010, 9, 1), pts: [7.7, 10.2, 12.5, 14.5, 16.0, 17.0, 17.2, 16.8, 15.7, 14.3, 12.7, 11.4, 10.6, 10.5, 11.0, 12.1, 13.7, 15.7, 18.0, 20.4, 22.9, 25.1, 27.0, 28.5, 29.3, 29.5, 28.9, 27.9], hits: [359.9], years: [['2011', 92], ['2012', 457]] as [string, number][], title: 'Once', dates: 'September 2011' },
]
export function onceOrThree(): string {
  const X = (t: number) => 14 + t * 0.482, Y = (v: number) => 178 - (v - 5) * 5.2
  const pic = (l: (typeof LOOPS)[number]) => `<svg viewBox="0 0 292 214" role="img" aria-label="Saturn crossing 18 degrees of Libra: ${l.title.toLowerCase()}, ${l.dates}"><path d="M8 ${f(Y(18))}H284" stroke="#EEF0FA" stroke-width="2" stroke-dasharray="3 5"/><text x="284" y="${f(Y(18) + 21)}" text-anchor="end" font-size="15" fill="#EEF0FA">18 Libra</text><path d="M${l.pts.map((v, i) => `${f(X(i * 20))} ${f(Y(v))}`).join('L')}" fill="none" stroke="${SATURN.color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>${l.hits.map((h, i) => `<circle cx="${f(X(h))}" cy="${f(Y(18))}" r="12" fill="#EEF0FA"/><text x="${f(X(h))}" y="${f(Y(18) + 5.5)}" text-anchor="middle" font-size="15" font-weight="700" fill="#12162E">${i + 1}</text>`).join('')}${l.years.map(([y, t]) => `<path d="M${f(X(t))} 186V193" stroke="#A3AACB"/><text x="${f(X(t))}" y="209" text-anchor="middle" font-size="14" fill="#A3AACB">${y}</text>`).join('')}</svg>`
  return `<figure class="lfloops"><figcaption>Two people born with Saturn at 18 Libra, and Saturn\u2019s path at their first return</figcaption><div>${LOOPS.map(l => `<div>${pic(l)}<small>Born ${l.born}</small><b>${l.title}</b><small>${l.dates}</small></div>`).join('')}</div></figure>`
}

// The article's 9 Virgo, for someone born September 21, 1932: when Jupiter came back, and the age then (the first crossing). From the engine, noon UT;
// _bcl-reference/mockups/jupiter40-data.ts prints them.
export const NINE_VIRGO: [string, string][] = [['Sept 1944', 'Almost 12'], ['Aug 1956', 'Almost 24'], ['Aug 1968', 'Almost 36'], ['Nov 1979', 'Age 47'], ['Oct 1991', 'Age 59'], ['Oct 2003', 'Age 71']]
export const sixReturns = () => `<figure class="lfsix"><figcaption>Born September 21, 1932, with Jupiter at 9 Virgo: the first time it came back on each lap</figcaption><ol>${NINE_VIRGO.map(([d, a]) => `<li><small>${d}</small><b>${a}</b></li>`).join('')}</ol></figure>`

// The article's 10 Taurus, for someone born June 10, 1940: the three days Saturn crossed 10 Scorpio, and the age then. Tested against lib/saturn-return.ts.
export const TEN_SCORPIO: [string, string][] = [['Nov 23, 1983', 'Age 43'], ['June 24, 1984', 'Age 44'], ['Aug 1, 1984', 'Age 44']]
export const threeCrossings = () => `<figure class="lfsix lfsat"><figcaption>Born June 10, 1940, with Saturn at 10 Taurus: the days it crossed 10 Scorpio</figcaption><ol>${TEN_SCORPIO.map(([d, a]) => `<li><small>${d}</small><b>${a}</b></li>`).join('')}</ol></figure>`

/** Two houses that face each other: birth Saturn in the first, Saturn passing through the second. */
export const facing = (rows: [number, string, number, string][], coin: (h: number) => string) => `<figure class="lfface"><figcaption>Saturn at birth, and the house across from it</figcaption><ul>${rows.map(([a, x, b, y]) => `<li><span>${coin(a)}${x}</span><i aria-hidden="true"></i><span>${coin(b)}${y}</span></li>`).join('')}</ul></figure>`

/** A tiny dial for one checkpoint: the birth spot at the top, Saturn where it has got to. */
export function dial(quarter: number): string {
  const [x, y] = [[12, 3.5], [3.5, 12], [12, 20.5], [20.5, 12]][quarter % 4]
  return `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="#8791CF" stroke-width="1.8"/>${quarter % 4 ? `<path d="M12 3.5L${x} ${y}" stroke="${HARD}" stroke-width="2"/><circle cx="12" cy="3.5" r="2.6" fill="#EEF0FA"/>` : ''}<circle cx="${x}" cy="${y}" r="${quarter % 4 ? 3.4 : 4.2}" fill="${SATURN.color}"/></svg>`
}
