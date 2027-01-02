// The learning path (owner OK 2026-12-06): existing teaching pages in one
// order, from first steps to timing techniques. /start shows the whole list;
// every page on it gets "Lesson N of M" and Back / Next links built from here,
// so reordering means editing this list only. `soon` marks a lesson not yet
// written: it shows on /start as coming, and Back / Next skip over it.

export interface Lesson { href: string; title: string; sub: string; soon?: boolean; extra?: boolean }
export interface Level { name: string; blurb: string; lessons: Lesson[] }

export const LEVELS: Level[] = [
  {
    name: 'Basics',
    blurb: 'What a chart is, the three signs to know first, and the twelve signs by element and mode.',
    lessons: [
      { href: '/blog/what-is-a-birth-chart', title: 'What is a birth chart?', sub: 'The sky at one moment, from one place' },
      { href: '/blog/birth-chart-vs-horoscope', title: 'Birth chart vs horoscope', sub: 'Why they are not the same thing' },
      { href: '/blog/the-big-three-astrology-sun-moon-rising', title: 'The Big Three', sub: 'Sun, Moon and rising' },
      { href: '/zodiac-signs', title: 'The twelve signs', sub: 'Each sign’s style, with real people' },
      { href: '/blog/fire-signs-aries-leo-sagittarius', title: 'Fire signs', sub: 'Aries, Leo, Sagittarius' },
      { href: '/blog/earth-signs-taurus-virgo-capricorn', title: 'Earth signs', sub: 'Taurus, Virgo, Capricorn' },
      { href: '/blog/air-signs-gemini-libra-aquarius', title: 'Air signs', sub: 'Gemini, Libra, Aquarius' },
      { href: '/blog/water-signs-cancer-scorpio-pisces', title: 'Water signs', sub: 'Cancer, Scorpio, Pisces' },
      { href: '/blog/cardinal-fixed-mutable-modalities', title: 'Cardinal, fixed, mutable', sub: 'How each sign starts, holds, or adapts' },
      { href: '/rising-signs', title: 'Rising signs', sub: 'The first impression, sign by sign' },
      { href: '/moon-signs', title: 'Moon signs', sub: 'How you feel, sign by sign' },
      { href: '/learn/practice-basics', title: 'Practice: the basics', sub: 'The Big Three on three real charts' },
    ],
  },
  {
    name: 'Building blocks',
    blurb: 'Planets, houses and aspects: every line in a chart, and how to read them together.',
    lessons: [
      { href: '/astrology-planets', title: 'The planets', sub: 'What is acting' },
      { href: '/astrology-houses', title: 'The houses', sub: 'Where in life it shows up' },
      { href: '/learn/angles', title: 'The four angles', sub: 'Rising, Midheaven, Descendant, IC' },
      { href: '/learn/house-systems', title: 'House systems', sub: 'Why sites show different houses' },
      { href: '/astrology-aspects', title: 'Aspects', sub: 'How two planets get along' },
      { href: '/blog/how-to-read-your-birth-chart', title: 'How to read your chart', sub: 'Step by step, in order' },
      { href: '/learn/putting-it-together', title: 'Putting it together', sub: 'From single lines to one person' },
      { href: '/learn/read-a-chart', title: 'Read a chart with me', sub: 'Tom Hanks, step by step, then your turn' },
      { href: '/astrology-interpretations', title: 'The interpretation library', sub: 'Every planet in every sign and house' },
    ],
  },
  {
    name: 'Going deeper',
    blurb: 'What makes one planet stronger than another, and the finer points of a chart.',
    lessons: [
      { href: '/blog/finding-your-dominant-planet', title: 'Your dominant planet', sub: 'The one that runs the show' },
      { href: '/blog/planetary-dignity-rulership-exaltation', title: 'Rulers and dignity', sub: 'Where a planet is at home' },
      { href: '/blog/retrograde-planet-in-birth-chart', title: 'Retrograde planets', sub: 'Planets that look like they back up' },
      { href: '/blog/outer-planets-uranus-neptune-pluto', title: 'The outer planets', sub: 'Uranus, Neptune, Pluto' },
      { href: '/blog/north-node-astrology-meaning', title: 'The North Node', sub: 'Where the Moon’s path crosses the Sun’s' },
      { href: '/blog/stellium-meaning-astrology', title: 'Stelliums', sub: 'Three or more planets together' },
      { href: '/blog/intercepted-signs-in-birth-chart', title: 'Intercepted signs', sub: 'Signs no house begins in' },
      { href: '/blog/what-to-do-without-birth-time', title: 'No birth time?', sub: 'What you can still read' },
      { href: '/blog/tropical-vs-sidereal-astrology', title: 'Tropical vs sidereal', sub: 'Two zodiacs, two answers' },
      { href: '/blog/lilith-in-your-birth-chart', title: 'Lilith', sub: 'Optional: an extra point', extra: true },
      { href: '/blog/part-of-fortune-where-you-thrive', title: 'Part of Fortune', sub: 'Optional: an extra point', extra: true },
      { href: '/blog/the-vertex-fated-encounters', title: 'The Vertex', sub: 'Optional: an extra point', extra: true },
      { href: '/learn/practice-deeper', title: 'Practice: going deeper', sub: 'Dignity, retrogrades, and stelliums on one chart' },
    ],
  },
  {
    name: 'Timing and people',
    blurb: 'How the sky after your birth meets your chart, and how two charts meet each other.',
    lessons: [
      { href: '/blog/moon-phases-meaning', title: 'Moon phases', sub: 'New to full and back' },
      { href: '/blog/eclipse-season-what-eclipses-mean', title: 'Eclipses', sub: 'What eclipse season is' },
      { href: '/blog/how-to-read-transits', title: 'Transits', sub: 'Today’s sky on your chart' },
      { href: '/blog/mercury-retrograde-meaning', title: 'Mercury retrograde', sub: 'What it is and is not' },
      { href: '/blog/saturn-return-explained', title: 'The Saturn return', sub: 'Around 29, and again' },
      { href: '/blog/the-jupiter-return', title: 'The Jupiter return', sub: 'About every 12 years' },
      { href: '/blog/the-saturn-opposition', title: 'The Saturn opposition', sub: 'The halfway point' },
      { href: '/blog/progressed-chart-explained', title: 'Progressions', sub: 'A day for a year' },
      { href: '/blog/your-progressed-moon', title: 'The progressed Moon', sub: 'A slow emotional clock' },
      { href: '/blog/what-is-a-solar-return', title: 'Solar returns', sub: 'A chart for each birthday' },
      { href: '/blog/synastry-relationship-astrology', title: 'Synastry', sub: 'Two charts side by side' },
      { href: '/blog/composite-chart-explained', title: 'Composite charts', sub: 'One chart for a couple' },
      { href: '/learn/practice-timing', title: 'Practice: timing', sub: 'Returns and progressions on one real chart' },
    ],
  },
]

const LIVE: (Lesson & { level: string; levelNo: number })[] = LEVELS.flatMap((l, i) =>
  l.lessons.filter(x => !x.soon).map(x => ({ ...x, level: l.name, levelNo: i + 1 })))

export const LESSON_COUNT = LIVE.length

/** The full page behind each lesson of the course on /start, in order: the titles and pages of COURSE in lib/course-steps.ts
 *  (tested), kept here so these pages don't load the whole course. */
export const COURSE_PAGES: { title: string; href: string }[] = [
  { title: 'What is a birth chart?', href: '/blog/what-is-a-birth-chart' },
  { title: 'The Big Three', href: '/blog/the-big-three-astrology-sun-moon-rising' },
  { title: 'Rising signs', href: '/rising-signs' },
  { title: 'Moon signs', href: '/moon-signs' },
  { title: 'Find all three', href: '/learn/practice-basics' },
  { title: 'The twelve signs', href: '/zodiac-signs' },
  { title: 'The planets', href: '/astrology-planets' },
  { title: 'The houses', href: '/astrology-houses' },
  { title: 'The four angles', href: '/learn/angles' },
  { title: 'Aspects', href: '/astrology-aspects' },
  { title: 'How to read a chart', href: '/blog/how-to-read-your-birth-chart' },
  { title: 'Read a chart with me', href: '/learn/read-a-chart' },
]
export const COURSE_COUNT = COURSE_PAGES.length

/** The course lesson a page goes with (`start` opens it on /start), and the one after it. Null for every other page. */
export function courseAt(path: string) {
  const clean = path.split(/[?#]/)[0].replace(/\/$/, ''), i = COURSE_PAGES.findIndex(x => x.href === clean)
  if (i < 0) return null
  const at = (k: number) => COURSE_PAGES[k] ? { n: k + 1, title: COURSE_PAGES[k].title, start: `/start#${k + 1}.1` } : null
  return { ...at(i)!, next: at(i + 1) }
}

/** Every live lesson in path order, with its level. The course on /start and by email is its own twelve (lib/course-steps.ts). */
export const PATH_LESSONS = LIVE

export interface LessonPlace { n: number; total: number; level: string; levelNo: number; prev: Lesson | null; next: Lesson | null }

/** Where a page sits on the path, or null if it is not a lesson. */
export function lessonAt(path: string): LessonPlace | null {
  const clean = path.split(/[?#]/)[0].replace(/\/$/, '') || '/'
  const i = LIVE.findIndex(x => x.href === clean)
  if (i < 0) return null
  return { n: i + 1, total: LIVE.length, level: LIVE[i].level, levelNo: LIVE[i].levelNo, prev: LIVE[i - 1] ?? null, next: LIVE[i + 1] ?? null }
}
