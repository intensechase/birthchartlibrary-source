import type { Asked } from '@/components/redesign/PracticeQuiz'
import { mod } from '@/lib/timing-sky'

// Lesson 47, Practice: timing (1/1/2027). Seven questions on Tom Hanks (July 9, 1956, 11:17 a.m., Concord, California, rated AA).
// Every number here is checked against the site's engine by scripts/check-practice-timing.ts.
export const ASC = 171.76
export const BORN: Record<'SATURN' | 'SUN', number> = { SATURN: 236.52, SUN: 107.48 }
/** Saturn every 7 days from January 1, 1985. */
export const PATH = [
  234.78, 235.42, 236, 236.52, 236.98, 237.36, 237.68, 237.91, 238.06, 238.12, 238.11, 238.01, 237.83, 237.57, 237.25, 236.86, 236.43, 235.95,
  235.45, 234.93, 234.4, 233.89, 233.4, 232.95, 232.54, 232.19, 231.9, 231.68, 231.54, 231.47, 231.49, 231.58, 231.75, 232, 232.32, 232.71,
  233.17, 233.69, 234.27, 234.9, 235.58, 236.3, 237.05, 237.83, 238.64, 239.46, 240.29, 241.12, 241.95, 242.77, 243.58, 244.36, 245.11,
]
export const pathAt = (day: number) => { const x = day / 7, i = Math.min(PATH.length - 2, Math.floor(x)); return PATH[i] + (PATH[i + 1] - PATH[i]) * (x - i) }
/** Days into 1985: January 22, April 22, October 17, and his birthday. */
export const CROSSED = [21, 111, 289], BIRTHDAY = 189
/** Degrees his progressed Sun has moved by 30, and when it gets to Leo. */
export const BY_30 = 28.66, TO_LEO = 120 - BORN.SUN

/** What the ring shows: how far the planet has gone since his birth (360 is once around), a sign in color, and the words in the middle. */
export interface Look { planet: 'SATURN' | 'SUN'; gone: number; sign?: number; mid: [string, string]; across?: boolean }
export interface Ask extends Asked { graph?: 'crossings' | 'birthday'; before: Look; after: Look }

const HOME: Look = { planet: 'SATURN', gone: 360, sign: 7, mid: ['Age 29', 'first return'] }
export const ASKS: Ask[] = [
  { ask: 'Tom Hanks has Saturn in Scorpio. At what age does it come back?', hint: 'Saturn spends about two and a half years in each of the 12 signs.', picks: ['About 12', 'About 29', 'About 44'], right: 1, whole: true,
    title: 'About 29', why: 'That\u2019s one trip around the zodiac. Coming back is called the Saturn return.',
    miss: { 0: 'Twelve years is a trip for Jupiter, which is faster.', 2: 'By 44 it\u2019s already halfway through a second trip.' },
    before: { planet: 'SATURN', gone: 0, sign: 7, mid: ['Birth', 'July 9, 1956'] }, after: HOME },
  { ask: 'Here\u2019s Saturn in 1985. How many times did it cross his birth spot?', hint: 'Follow the curve from January to December.', picks: ['Once', 'Twice', 'Three times'], right: 2, whole: true, graph: 'crossings',
    title: 'Three times', why: 'It crossed in January, backed over the spot in April, and crossed again in October.',
    miss: { 0: 'January is the first one. Keep following the curve.', 1: 'You have January and April. Look at the fall.' },
    before: HOME, after: HOME },
  { ask: 'He turned 29 on July 9. Where was Saturn that day?', hint: 'Find July 9. Up is forward through the zodiac.', picks: ['Right on it', 'Behind it', 'Past it'], right: 1, whole: true, graph: 'birthday',
    title: 'Behind it', why: 'It had backed up almost 5 degrees. A return follows the planet, not the birthday.',
    miss: { 0: 'On July 9 the curve is well below the dashed line.', 2: 'It went past in January, then it backed up.' },
    before: HOME, after: HOME },
  { ask: 'Saturn is straight across, for the second time. How old was he?', hint: 'The first time, he was 14. Add one full trip, about 29 years.', picks: ['About 36', 'About 44', 'About 59'], right: 1, whole: true,
    title: 'About 44', why: 'One trip and a half. This is the Saturn opposition, a time to look things over.',
    miss: { 0: 'At 36 it\u2019s only a quarter of the way into the second trip.', 2: 'At 59 it\u2019s back at the birth spot, not across from it.' },
    before: { planet: 'SATURN', gone: 540, mid: ['Age ?', 'trip two'], across: true }, after: { planet: 'SATURN', gone: 540, mid: ['Age 44', '1\u00bd trips'], across: true } },
  { ask: 'In progressions, a day stands for a year. Which day stands for age 30?', hint: 'He was born on July 9. Count 30 days.', picks: ['July 9', 'July 30', 'August 8'], right: 2, whole: true,
    title: 'August 8, 1956', why: 'He was 30 days old. That day\u2019s sky is his progressed chart for age 30.',
    miss: { 0: 'July 9 is the day he was born, so it stands for age 0.', 1: 'July 30 is only 21 days later, so it stands for age 21.' },
    before: { planet: 'SUN', gone: 0, sign: 3, mid: ['Day 0', 'July 9'] }, after: { planet: 'SUN', gone: BY_30, sign: 4, mid: ['Day 30', 'August 8'] } },
  { ask: 'By 30 his progressed Sun is in Leo. How old was he when it got there?', hint: 'It had 12 and a half degrees to go, at almost one a year.', picks: ['About 3', 'About 13', 'About 23'], right: 1, whole: true,
    title: 'About 13', why: 'A Sun near the end of its sign moves on even younger.',
    miss: { 0: 'By 3 it had moved only about 3 degrees.', 2: 'By 23 it was already 9 degrees into Leo.' },
    before: { planet: 'SUN', gone: BY_30, sign: 4, mid: ['Age 30', 'Sun in Leo'] }, after: { planet: 'SUN', gone: TO_LEO, sign: 4, mid: ['Age 13', 'into Leo'] } },
  { ask: 'Which one comes back to its birth spot around every birthday?', hint: 'It takes a year to go around.', picks: ['Sun', 'Moon', 'Saturn'], right: 0, whole: true,
    title: 'The Sun', why: 'That\u2019s the solar return. Its chart is read for the year ahead.',
    miss: { 1: 'The Moon comes back about every 27 days, birthday or not.', 2: 'Saturn takes about 29 years.' },
    before: { planet: 'SUN', gone: 0, mid: ['Birth', 'July 9'] }, after: { planet: 'SUN', gone: 360, sign: 3, mid: ['Birthday', 'every year'] } },
]
export const placeOf = (planet: Look['planet'], gone: number) => mod(BORN[planet] + gone)

/** His dates so far, in order of age. */
export const DATES: [planet: string, what: string, years: string, age: string][] = [
  ['JUPITER', 'First Jupiter return', '1967 and 1968', '11'],
  ['SUN', 'Progressed Sun enters Leo', '1969', '13'],
  ['SATURN', 'First Saturn opposition', '1971', '14'],
  ['SATURN', 'First Saturn return', '1985', '28\u201329'],
  ['SATURN', 'Second Saturn opposition', '2000 and 2001', '43\u201344'],
  ['SATURN', 'Second Saturn return', '2014', '58'],
]
