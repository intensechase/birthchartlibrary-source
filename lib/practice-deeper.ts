import type { Asked } from '@/components/redesign/PracticeQuiz'

// Lesson 34, Practice: going deeper (1/1/2027). Seven questions on Madonna's chart (August 16, 1958, 7:05 a.m., Bay City, rated AA).
// Every number here is checked against the site's engine by scripts/check-practice-deeper.ts.
export const ASC = 158.26
/** Where the 12 houses start, 1st to 12th (Placidus). */
export const CUSPS = [158.26, 181.5, 210.1, 243.7, 279.0, 310.9, 338.26, 1.5, 30.1, 63.7, 99.0, 130.9]
/** Place in the zodiac, house, and depth in the drawing (0 is nearest the ring): six planets share 41 degrees, so they can't share one circle. */
export const SPOTS: [id: string, lon: number, house: number, depth: 0 | 1 | 2][] = [
  ['SUN', 143.11, 12, 0], ['MOON', 161.54, 1, 0], ['MERCURY', 155.66, 12, 1], ['VENUS', 120.54, 11, 0], ['MARS', 45.39, 9, 0],
  ['JUPITER', 206.4, 2, 0], ['SATURN', 259.14, 4, 0], ['URANUS', 132.69, 12, 1], ['NEPTUNE', 212.3, 3, 1], ['PLUTO', 151.72, 12, 2],
]
export const RETRO = ['MERCURY', 'SATURN']

/** What the drawing shows: signs (or houses) lit on the ring, and the planets in full color (all ten when left out). */
export interface Look { signs?: number[]; house?: number; planets?: string[]; across?: boolean }
export interface Ask extends Asked { ring?: 'houses'; before: Look; after: Look }

const LEO = ['SUN', 'VENUS', 'URANUS'], VIRGO = ['MOON', 'MERCURY', 'PLUTO']
export const ASKS: Ask[] = [
  { ask: 'Three planets are in Leo. Which one is at home there?', hint: 'A planet is at home in a sign it rules.', picks: ['Sun', 'Venus', 'Uranus'], right: 0,
    title: 'The Sun', why: 'The Sun rules Leo and no other sign. A planet at home gets to work its own way.',
    miss: { 1: 'Venus is at home in Taurus and Libra.', 2: 'Uranus goes with Aquarius, straight across from Leo.' },
    before: { signs: [4], planets: LEO }, after: { signs: [4], planets: ['SUN'] } },
  { ask: 'Mercury is in Virgo. How strong is it there?', hint: 'Exalted means honored, like a special guest.', picks: ['At home', 'Exalted', 'Both'], right: 2, whole: true,
    title: 'Both at once', why: 'Mercury is the only planet that gets both in one sign.',
    miss: { 0: 'It is at home in Virgo, but that\u2019s only half of it.', 1: 'It is exalted in Virgo, but that\u2019s only half of it.' },
    before: { signs: [5], planets: ['MERCURY'] }, after: { signs: [5], planets: ['MERCURY'] } },
  { ask: 'Mars is in Taurus, straight across from a sign it rules. Which one?', hint: 'Start at Taurus and go through the middle.', picks: ['Libra', 'Scorpio', 'Aries'], right: 1,
    title: 'Scorpio', why: 'Across from home is called detriment. Mars still does its job, with more effort.',
    miss: { 0: 'Libra is one sign short, and it belongs to Venus.', 2: 'Mars does rule Aries, but Aries is right next door.' },
    before: { signs: [1], planets: ['MARS'] }, after: { signs: [1, 7], planets: ['MARS'], across: true } },
  { ask: 'Mercury and Saturn have an R, for retrograde. Which R is rarer?', hint: 'The faster planet spends less time going backward.', picks: ['Mercury\u2019s', 'Saturn\u2019s', 'Same'], right: 0, whole: true,
    title: 'Mercury\u2019s', why: 'It\u2019s retrograde 19 percent of the time, Saturn over a third. Rarer is more personal.',
    miss: { 1: 'Saturn is retrograde for more than four months of every year.', 2: 'One of them spends almost twice as long that way.' },
    before: { planets: RETRO }, after: { planets: ['MERCURY'] } },
  { ask: 'Three or more planets in one sign is a stellium. How many does she have?', hint: 'Count the planets in each slice.', picks: ['One', 'Two', 'Three'], right: 1, whole: true,
    title: 'Two, side by side', why: 'Leo has the Sun, Venus, and Uranus. Virgo has the Moon, Mercury, and Pluto.',
    miss: { 0: 'There\u2019s another one right next to it.', 2: 'Only two signs are that full. The rest have one planet or none.' },
    before: {}, after: { signs: [4, 5], planets: [...LEO, ...VIRGO] } },
  { ask: 'Now the ring shows her houses. Which one has four planets?', hint: 'The same planets, counted a different way.', picks: ['11th', '12th', '1st'], right: 1, ring: 'houses',
    title: 'The 12th house', why: 'Sun, Mercury, Uranus, and Pluto. You need a birth time to count by house.',
    miss: { 0: 'Venus is alone in the 11th.', 2: 'Only the Moon is in the 1st.' },
    before: {}, after: { house: 12, planets: ['SUN', 'MERCURY', 'URANUS', 'PLUTO'] } },
  { ask: 'Which planet carries the most weight in her chart?', hint: 'Virgo was rising. Who rules Virgo?', picks: ['Sun', 'Moon', 'Mercury'], right: 2, whole: true,
    title: 'Mercury', why: 'It rules her rising sign, sits near the rising point, and is strong in Virgo.',
    miss: { 0: 'The Sun is strong in Leo, but it doesn\u2019t rule her rising sign.', 1: 'The Moon is close to the rising point, but it doesn\u2019t rule Virgo.' },
    before: { signs: [5], planets: ['SUN', 'MOON', 'MERCURY'] }, after: { signs: [5], planets: ['MERCURY'] } },
]

/** The seven traditional planets, and what each one's sign gives it. */
export const STANDING: [id: string, sign: string, standing: string][] = [
  ['SUN', 'Leo', 'At home'], ['MOON', 'Virgo', 'Blank'], ['MERCURY', 'Virgo', 'At home, exalted'], ['VENUS', 'Leo', 'Blank'],
  ['MARS', 'Taurus', 'Detriment'], ['JUPITER', 'Libra', 'Blank'], ['SATURN', 'Sagittarius', 'Blank'],
]
/** Her crowd by each house system. */
export const CROWDS: [system: string, house: number, planets: string[]][] = [
  ['Placidus', 12, ['SUN', 'MERCURY', 'URANUS', 'PLUTO']], ['Whole Sign', 12, ['SUN', 'VENUS', 'URANUS']], ['Whole Sign', 1, ['MOON', 'MERCURY', 'PLUTO']],
]
