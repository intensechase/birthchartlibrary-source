import { near } from '@/lib/timing-sky'

// Lesson 12, Practice: the basics (1/1/2027). Seven questions on three real charts, easiest first.
// Every position and time here is checked against the site's engine by scripts/check-practice-basics.ts.
export interface Sky { asc: number | null; turn: number; sun: number; moon: number | null }
export const SKIES: Record<'zendaya' | 'beyonce' | 'later' | 'swift', Sky> = {
  zendaya: { asc: 307.17, turn: 307.17, sun: 159.83, moon: 37.13 },
  beyonce: { asc: 29.0, turn: 29.0, sun: 162.46, moon: 236.73 },
  /** Beyoncé, born ten minutes later. */
  later: { asc: 32.36, turn: 32.36, sun: 162.46, moon: 236.82 },
  /** No birth time: no rising sign, and no one place for the Moon. Aries is drawn at the left. */
  swift: { asc: null, turn: 0, sun: 261.67, moon: null },
}
/** Taylor Swift's birth day in West Reading, in minutes after midnight. */
export const SWIFT_MOON = { from: 88.28, to: 102.73, turns: 169 }
export const SWIFT_RISING: [number, number][] = [[0, 5], [36, 6], [187, 7], [339, 8], [481, 9], [596, 10], [682, 11], [754, 0], [826, 1], [913, 2], [1027, 3], [1169, 4], [1321, 5]]

export interface Ask {
  who: string; sky: keyof typeof SKIES; then?: keyof typeof SKIES
  ask: string; hint?: string; picks: string[]; right: number
  /** Signs lit before the answer (plain) and after it (in their element's color). */
  lit?: number[]; shows: number[]
  title: string; why: string; miss: Record<number, string>
}
export const ASKS: Ask[] = [
  { who: 'Zendaya', sky: 'zendaya', ask: 'Which sign is Zendaya\u2019s Sun in?', hint: 'Find the Sun, then look straight out to the ring.', picks: ['Leo', 'Virgo', 'Libra'], right: 1, shows: [5],
    title: 'Virgo Sun', why: 'Look straight out from the Sun to the ring. The M with a crossed leg is Virgo.',
    miss: { 0: 'Leo is the loop with a curly tail, one sign over.', 2: 'Libra is the line with a bump over it, one sign over.' } },
  { who: 'Zendaya', sky: 'zendaya', ask: 'Which sign is her Moon in?', picks: ['Aries', 'Gemini', 'Taurus'], right: 2, lit: [5], shows: [5, 1],
    title: 'Taurus Moon', why: 'The circle with two horns is Taurus, the bull.',
    miss: { 0: 'Aries is the ram\u2019s horns, with no head under them.', 1: 'Gemini looks like the Roman numeral two.' } },
  { who: 'Zendaya', sky: 'zendaya', ask: 'Which sign was rising when she was born?', hint: 'Rising is the dot at the left edge.', picks: ['Capricorn', 'Aquarius', 'Pisces'], right: 1, lit: [5, 1], shows: [5, 1, 10],
    title: 'Aquarius rising', why: 'Rising is always at the left edge of a chart. The two waves are Aquarius.',
    miss: { 0: 'Capricorn is next door, just above. Look for two waves.', 2: 'Pisces is next door, just below. Look for two waves.' } },
  { who: 'Zendaya', sky: 'zendaya', ask: 'Virgo, Taurus, Aquarius. Which element does she have twice?', picks: ['Fire', 'Earth', 'Air', 'Water'], right: 1, lit: [5, 1, 10], shows: [5, 1, 10],
    title: 'Earth, twice', why: 'Virgo and Taurus are earth. Aquarius sounds like water, but it\u2019s an air sign.',
    miss: { 0: 'The fire signs are Aries, Leo, and Sagittarius. She has none here.', 2: 'She has one air sign, Aquarius. Another element has two.', 3: 'Aquarius fools a lot of people. It carries the water, but it\u2019s an air sign.' } },
  { who: 'Beyonc\u00e9', sky: 'beyonce', ask: 'Beyonc\u00e9 has Virgo, Scorpio, and Aries. Which one is cardinal?', hint: 'One starts things, one holds on, and one adjusts.', picks: ['Virgo', 'Scorpio', 'Aries'], right: 2, lit: [5, 7, 0], shows: [0],
    title: 'Aries, the starter', why: 'Cardinal signs start things. Scorpio is fixed and holds on. Virgo is mutable and adjusts.',
    miss: { 0: 'Virgo is mutable: it adjusts. Cardinal signs start things.', 1: 'Scorpio is fixed: it holds on. Cardinal signs start things.' } },
  { who: 'Beyonc\u00e9', sky: 'beyonce', then: 'later', ask: 'Say she was born ten minutes later. What would change?', picks: ['Sun sign', 'Moon sign', 'Rising sign'], right: 2, lit: [0], shows: [1],
    title: 'Her rising sign', why: 'The ring turned a little, and Aries became Taurus. The Sun and Moon kept their signs.',
    miss: { 0: 'It takes a month to cross one sign.', 1: 'It takes two days or more to cross one sign.' } },
  { who: 'Taylor Swift', sky: 'swift', ask: 'Taylor Swift\u2019s birth time isn\u2019t known. Which can we be sure of?', hint: 'No birth time, so there\u2019s no rising dot on this one.', picks: ['Sun sign', 'Moon sign', 'Rising sign'], right: 0, shows: [8],
    title: 'Only her Sun sign', why: 'Sagittarius, all day long. The Moon changed signs before dawn, so it could be either.',
    miss: { 1: 'Most birthdays give you the Moon sign. On hers, the Moon changed signs.', 2: 'That\u2019s the first thing to go. It changes about every two hours.' } },
]

/** Part of the way from one sky to another, the short way around. */
export function between(a: Sky, b: Sky, k: number): { turn: number; sun: number; moon: number | null } {
  const go = (x: number, y: number) => x + near(y, x) * k
  return { turn: go(a.turn, b.turn), sun: go(a.sun, b.sun), moon: a.moon === null || b.moon === null ? b.moon : go(a.moon, b.moon) }
}
