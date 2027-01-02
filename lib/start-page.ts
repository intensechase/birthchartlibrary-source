// The rest of /start (owner 1/1/2027): the cards for the twelve lessons, in three groups, and the other pages by topic.
// Every page on the learning path (lib/learn-path.ts) is here once, as a lesson or under a topic (tested).
import { DISC, GROUP_COLOR } from '@/lib/redesign/astro'
import type { VDisc } from '@/lib/redesign/celeb-view'
import { PATH_LESSONS } from '@/lib/learn-path'

export interface Card { sub: string; disc?: VDisc; face?: string }
/** One per lesson, in the order of COURSE (lib/course-steps.ts). `face` is a person's photo in place of a disc. */
export const CARDS: Card[] = [
  { sub: 'The sky when you were born', disc: { color: DISC.NEPTUNE, mark: 'Receptive' } },
  { sub: 'Three signs to know first', disc: { color: DISC.SUN, icon: 'sun' } },
  { sub: 'How you come across', disc: { color: DISC.RISING, icon: 'ascendant' } },
  { sub: 'What you need', disc: { color: DISC.MOON, icon: 'moon' } },
  { sub: 'Practice on Zendaya\u2019s chart', face: 'zendaya' },
  { sub: 'Two questions, and you know all twelve', disc: { color: GROUP_COLOR.Fire, icon: 'aries' } },
  { sub: 'Ten planets, ten jobs', disc: { color: DISC.SATURN, icon: 'saturn' } },
  { sub: 'The parts of your life', disc: { color: GROUP_COLOR.Earth, text: '10', house: 10 } },
  { sub: 'The four points that stand out', disc: { color: DISC.URANUS, icon: 'midheaven' } },
  { sub: 'How planets get along', disc: { color: DISC.VENUS, icon: 'trine' } },
  { sub: 'Four steps, in order', disc: { color: DISC.MERCURY, icon: 'mercury' } },
  { sub: 'Tom Hanks, start to finish', face: 'tom-hanks' },
]
export const GROUPS: { title: string; from: number; to: number }[] = [
  { title: 'Sun, Moon, and rising', from: 0, to: 5 },
  { title: 'The parts of a chart', from: 5, to: 10 },
  { title: 'Put it together', from: 10, to: 12 },
]

export interface Page { href: string; title: string; sub: string }
const path = (...hrefs: string[]): Page[] => hrefs.map(h => { const { href, title, sub } = PATH_LESSONS.find(l => l.href === h)!; return { href, title, sub } })
export const TOPICS: { title: string; sub: string; disc: VDisc; pages: Page[] }[] = [
  { title: 'Signs and elements', sub: 'Fire, earth, air, and water', disc: { color: GROUP_COLOR.Fire, mark: 'Fire' }, pages: path(
    '/blog/fire-signs-aries-leo-sagittarius', '/blog/earth-signs-taurus-virgo-capricorn', '/blog/air-signs-gemini-libra-aquarius', '/blog/water-signs-cancer-scorpio-pisces', '/blog/cardinal-fixed-mutable-modalities') },
  { title: 'Planets and points', sub: 'Retrogrades, rulers, the North Node', disc: { color: DISC.SATURN, icon: 'saturn' }, pages: path(
    '/blog/finding-your-dominant-planet', '/blog/planetary-dignity-rulership-exaltation', '/blog/retrograde-planet-in-birth-chart', '/blog/outer-planets-uranus-neptune-pluto', '/blog/north-node-astrology-meaning',
    '/blog/stellium-meaning-astrology', '/blog/lilith-in-your-birth-chart', '/blog/part-of-fortune-where-you-thrive', '/blog/the-vertex-fated-encounters') },
  { title: 'Reading a chart', sub: 'No birth time, house systems', disc: { color: DISC.MERCURY, icon: 'mercury' }, pages: path(
    '/blog/birth-chart-vs-horoscope', '/blog/what-to-do-without-birth-time', '/learn/house-systems', '/blog/intercepted-signs-in-birth-chart', '/blog/tropical-vs-sidereal-astrology', '/learn/putting-it-together',
    '/astrology-interpretations', '/learn/practice-deeper') },
  { title: 'Timing', sub: 'Transits, eclipses, and your Saturn return', disc: { color: DISC.MOON, icon: 'moon' }, pages: path(
    '/blog/moon-phases-meaning', '/blog/eclipse-season-what-eclipses-mean', '/blog/how-to-read-transits', '/blog/mercury-retrograde-meaning', '/blog/saturn-return-explained', '/blog/the-jupiter-return',
    '/blog/the-saturn-opposition', '/blog/progressed-chart-explained', '/blog/your-progressed-moon', '/blog/what-is-a-solar-return', '/learn/practice-timing') },
  { title: 'Love and two charts', sub: 'Venus signs, partners, comparing', disc: { color: DISC.VENUS, icon: 'venus' }, pages: [
    { href: '/blog/your-venus-sign-love-beauty-values', title: 'Your Venus sign', sub: 'How you love and what you value' },
    { href: '/blog/your-7th-house-ruler', title: 'Your 7th house ruler', sub: 'Where partnership lives in your chart' },
    { href: '/blog/reading-your-partners-birth-chart', title: 'Your partner\u2019s chart', sub: 'How to read it' },
    ...path('/blog/synastry-relationship-astrology', '/blog/composite-chart-explained'),
    { href: '/compatibility', title: 'Sign compatibility', sub: 'How two signs get along' }] },
  { title: 'More to explore', sub: 'Today\u2019s sky, the glossary, and books', disc: { color: DISC.NEPTUNE, icon: 'neptune' }, pages: [
    { href: '/sky', title: 'The sky now', sub: 'Where the planets are today' },
    { href: '/glossary', title: 'Glossary', sub: 'Every term in plain words' },
    { href: '/chinese-zodiac', title: 'Chinese zodiac', sub: 'Your animal and element' },
    { href: '/reading-room', title: 'The reading room', sub: 'Astrology books worth owning' },
    { href: '/method', title: 'How charts are made', sub: 'Where the numbers come from' }] },
]
