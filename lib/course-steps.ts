// The course on /start (owner yes 1/1/2027): twelve short lessons, one idea per screen. The first five are built here;
// the rest open the full page until theirs is written. The 47 lesson pages stay as the library behind it
// (lib/learn-path.ts). Pictures are Frida Kahlo's sky from the site's own engine (lib/day-sky.ts); lesson 5 is Zendaya's.
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { BORN, DAY, clockAt } from '@/lib/day-sky'
import { dateAt, moonAt, signOf, sunAt } from '@/lib/moon-month'

export type Point = 'sun' | 'moon' | 'rising'
type Words = Partial<Record<Point, [name: string, meaning?: string]>>
export interface Pic {
  alt: string
  at?: number        // half hours after midnight on her birthday; left out, the time she was born
  day?: number       // days after her birth: the month picture, with the Moon's sign lit and no horizon
  her?: boolean      // Zendaya's chart instead of Frida's
  tap?: boolean      // each sign on the ring can be tapped
  lit?: number[]     // signs in their colors, in place of the rising one
  show?: Point[]     // the points drawn
  words?: Words
  signs?: boolean    // light up each point's own sign
  ring?: boolean     // all twelve signs, with the rising one lit
  aim?: Point        // a line from this point straight out to its sign, after a wrong tap
  hot?: Point        // the one that stays bright
  you?: boolean; sky?: boolean; line?: boolean
}
export interface Step {
  h: string
  p?: string
  pic: Pic
  ask?: { options: string[]; right: number; yes: [lead: string, rest: string]; no: string; hot?: Point }
  /** Find it on the chart: tap the sign this point is in. */
  find?: { point: Point; right: number; yes: [lead: string, rest: string]; how: string }
  do?: 'three' | 'slide' | 'month' | 'chart'
}
export interface CourseLesson { title: string; href: string; steps?: Step[] }

export const POINTS: Point[] = ['sun', 'moon', 'rising']
export const MEANING: Record<Point, [string, string]> = {
  sun: ['Sun', 'who you\u2019re aiming to be'], moon: ['Moon', 'what you need'], rising: ['Rising', 'how you come across'],
}
const NAMES: Words = { sun: ['Sun'], moon: ['Moon'], rising: ['Rising'] }
export const THREE: Pic = { show: POINTS, words: MEANING, alt: 'Sun: who you\u2019re aiming to be. Moon: what you need. Rising: how you come across.' }
const PLAIN_THREE: Pic = { show: POINTS, words: NAMES, alt: 'The Sun and the Moon in the sky, and the rising point on the left.' }
export const THREE_SIGNS: Pic = { ...PLAIN_THREE, signs: true, alt: 'Frida Kahlo\u2019s Sun in Cancer, Moon in Taurus, and Leo rising.' }

/** Zendaya, September 1, 1996, 6:01 p.m., rated AA: the same numbers as lib/practice-basics.ts, which a script checks. */
export const ZENDAYA: [sun: number, moon: number, rising: number] = [159.83, 37.13, 307.17]
const HERS: Pic = { her: true, ring: true, tap: true, show: POINTS, words: NAMES, lit: [], alt: 'Zendaya\u2019s chart. Tap a sign on the edge.' }

export const COURSE: CourseLesson[] = [
  { title: 'What is a birth chart?', href: '/blog/what-is-a-birth-chart', steps: [
    { h: 'A birth chart is a picture of the sky', p: 'It shows where everything was at the moment you were born. You\u2019re in the middle, looking out.', pic: { you: true, alt: 'A circle with you in the middle.' } },
    { h: 'The line is the horizon', p: 'Above it is the sky you could see. Below it is the part hidden by the ground.', pic: { sky: true, line: true, alt: 'The top half is the sky you can see. The bottom half is hidden below you.' } },
    { h: 'Was she born in the day or at night?', p: 'This is the painter Frida Kahlo\u2019s sky. Look for the Sun.', pic: { line: true, show: ['sun'], words: NAMES, alt: 'The Sun is above the line.' },
      ask: { options: ['Day', 'Night'], right: 0, yes: ['Yes, day.', 'The Sun is above the line. She was born at 8:30 in the morning.'], no: 'Look again. The Sun is above the line, so it was up. She was born in the day.' } },
    { h: 'You just read a chart', p: 'The top half is the sky you could see. If the Sun\u2019s up there, you were born in the day.', pic: { line: true, show: ['sun'], words: { sun: ['Sun', 'up, so it was day'] }, alt: 'The Sun is above the line, so it was day.' } },
  ] },
  { title: 'The Big Three', href: '/blog/the-big-three-astrology-sun-moon-rising', steps: [
    { h: 'Three things to know first', p: 'Everyone has all three. Tap each one.', pic: PLAIN_THREE, do: 'three' },
    { h: 'Each one is in a sign', p: 'Frida\u2019s Sun was in Cancer, her Moon was in Taurus, and Leo was rising. The sign describes what each one is like.', pic: { ...THREE_SIGNS, words: { sun: ['Cancer', 'caring and protective'], moon: ['Taurus', 'steady and patient'], rising: ['Leo', 'warm and proud'] } } },
    { h: 'People met Frida. What did they see first?', p: 'Which of the three is how you come across?', pic: THREE_SIGNS,
      ask: { options: ['Sun', 'Moon', 'Rising'], right: 2, yes: ['Yes, her rising sign.', 'Leo is warm and proud. She wore flowers in her hair and long, bright dresses.'], no: 'Not that one. The Sun is who you\u2019re aiming to be, and the Moon is what you need. It\u2019s her rising sign.', hot: 'rising' } },
    { h: 'Now you know the Big Three', p: 'Next time someone says \u201cI\u2019m a Leo,\u201d you know they mean their Sun. They have two more.', pic: THREE },
  ] },
  { title: 'Rising signs', href: '/rising-signs', steps: [
    { h: 'The sky keeps turning', p: 'Your rising sign is the one that was coming up in the east when you were born. East is on the left.', pic: { ring: true, show: ['sun', 'rising'], words: { rising: ['East', 'Leo is coming up'] }, alt: 'The twelve signs around the edge. Leo is on the left, in the east, coming up.' } },
    { h: 'Slide through the day', p: 'The Sun stays in Cancer all day. The rising sign changes about every two hours, so the time you were born matters.', pic: { ring: true, show: ['sun', 'rising'], alt: '' }, do: 'slide' },
    { h: 'Same day, same hospital', p: 'One baby comes at 6 a.m. and one at 6 p.m. Do they have the same rising sign?', pic: { ring: true, show: ['sun', 'rising'], alt: 'The twelve signs, with Leo rising.' },
      ask: { options: ['Same', 'Different'], right: 1, yes: ['Right, different.', 'On Frida\u2019s birthday, Cancer was rising at 6 a.m. and Capricorn at 6 p.m.'], no: 'It\u2019s different. In 12 hours the sky turns about halfway around. On Frida\u2019s birthday it went from Cancer to Capricorn.' } },
    { h: 'Now find your own three', p: 'Make your chart and look for your Sun, your Moon, and your rising sign. You\u2019ll need your birth time for the rising sign.', pic: PLAIN_THREE, do: 'chart' },
  ] },
  { title: 'Moon signs', href: '/moon-signs', steps: [
    { h: 'Your Moon is what you need', p: 'It\u2019s what helps you feel at home, and how you react before you\u2019ve had time to think.', pic: { show: ['moon'], words: { moon: ['Moon', 'what you need'] }, alt: 'The Moon in the sky. Moon: what you need.' } },
    { h: 'Slide through a month', p: 'The Moon spends two or three days in each sign. It goes through all twelve in about a month.', pic: { day: 0, show: ['moon'], alt: '' }, do: 'month' },
    { h: 'What would a Taurus Moon want?', p: 'Frida had one. It\u2019s steady and patient. What sounds good after a hard day?', pic: { show: ['moon'], signs: true, words: { moon: ['Taurus', 'steady and patient'] }, alt: 'Frida Kahlo\u2019s Moon in Taurus.' },
      ask: { options: ['Dinner at home', 'A loud party'], right: 0, yes: ['Yes, dinner at home.', 'Taurus likes comfort and things it already knows.'], no: 'Probably not. Taurus likes comfort and things it already knows, so dinner at home sounds better.' } },
    { h: 'Now find your Moon sign', p: 'Make your chart and look for the Moon. Your birthday may be enough. If the Moon changed signs that day, you\u2019ll need your birth time too.', pic: { show: ['moon'], words: { moon: ['Moon', 'what you need'] }, alt: 'The Moon in the sky.' }, do: 'chart' },
  ] },
  { title: 'Find all three', href: '/learn/practice-basics', steps: [
    { h: 'Find Zendaya\u2019s Sun sign', p: 'Start at the Sun and go straight out to the edge. Tap the symbol you reach.', pic: HERS,
      find: { point: 'sun', right: 5, yes: ['Yes, Virgo.', 'It\u2019s careful and exact.'], how: 'Follow the line from the Sun.' } },
    { h: 'Now her Moon sign', p: 'It works the same way. Go straight out from the Moon.', pic: { ...HERS, lit: [5] },
      find: { point: 'moon', right: 1, yes: ['Yes, Taurus.', 'It\u2019s steady and patient, and it\u2019s Frida\u2019s Moon sign too.'], how: 'Follow the line from the Moon.' } },
    { h: 'Last one: her rising sign', p: 'It\u2019s always on the left. Go straight out from the dot.', pic: { ...HERS, lit: [5, 1] },
      find: { point: 'rising', right: 10, yes: ['Yes, Aquarius.', 'It\u2019s original and independent.'], how: 'Follow the line from the dot.' } },
    { h: 'You found all three', p: 'It works the same way on every chart. Try it on yours.', pic: { her: true, ring: true, lit: [5, 1, 10], show: POINTS, words: { sun: ['Virgo'], moon: ['Taurus'], rising: ['Aquarius'] }, alt: 'Zendaya\u2019s Sun in Virgo, Moon in Taurus, and Aquarius rising.' }, do: 'chart' },
  ] },
  { title: 'The twelve signs', href: '/zodiac-signs' },
  { title: 'The planets', href: '/astrology-planets' },
  { title: 'The houses', href: '/astrology-houses' },
  { title: 'The four angles', href: '/learn/angles' },
  { title: 'Aspects', href: '/astrology-aspects' },
  { title: 'How to read a chart', href: '/blog/how-to-read-your-birth-chart' },
  { title: 'Read a chart with me', href: '/learn/read-a-chart' },
]

// What marks a lesson as done in this browser (lib/path-progress.ts): its last screen here, or its full page opened.
export const doneKey = (i: number) => COURSE[i].steps ? `/start#${i + 1}` : COURSE[i].href
export const stepHash = (lesson: number, step: number) => `${lesson + 1}.${step + 1}`
export function readHash(hash: string): [lesson: number, step: number] | null {
  const m = /^#?(\d{1,2})\.(\d{1,2})$/.exec(hash)
  return m && COURSE[+m[1] - 1]?.steps?.[+m[2] - 1] ? [+m[1] - 1, +m[2] - 1] : null
}

const f = (n: number) => Math.round(n * 10) / 10, C = 180, R = 140, EDGE = 174, INK = '#12162E', RISE = '#C3CBFF'
export const signAtTime = (t: number, p: 0 | 1 | 2 = 2) => SIGN_NAMES[Math.floor(DAY[t][p] / 30) % 12]
export const signColor = (sign: string) => GROUP_COLOR[ELEMENT_OF[sign]]
export const moonSign = (day: number) => SIGN_NAMES[signOf(moonAt(day))]
export const monthAlt = (day: number) => `${dateAt(day)}: the Moon is in ${moonSign(day)}.`
export const slideAlt = (t: number) => `${clockAt(t)}: ${signAtTime(t)} is rising.`

export function coursePic(o: Pic): string {
  const month = o.day !== undefined, [sun, moon, asc] = month ? [sunAt(o.day!), moonAt(o.day!) % 360, 0] : o.her ? ZENDAYA : DAY[o.at ?? BORN], lit = o.lit ?? [Math.floor((month ? moon : asc) / 30)], lon = { sun, moon, rising: asc }, show = o.show ?? []
  const at = (l: number, r: number): [number, number] => { const a = (180 + l - asc) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
  const glyph = (id: string, [x, y]: [number, number], size: number, color: string) => `<svg x="${f(x - size / 2)}" y="${f(y - size / 2)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id}"/></svg>`
  const wedge = (i: number) => `<path d="M${at(i * 30, EDGE).join(' ')}A${EDGE} ${EDGE} 0 0 0 ${at(i * 30 + 30, EDGE).join(' ')}L${at(i * 30 + 30, R).join(' ')}A${R} ${R} 0 0 1 ${at(i * 30, R).join(' ')}Z" fill="${signColor(SIGN_NAMES[i])}"/>`
  const mid = (i: number) => at(i * 30 + 15, 157), dim = (k: Point) => o.hot && o.hot !== k ? ' opacity=".3"' : ''
  // The tap area reaches in past the ring, so a finger doesn't have to be exact.
  const hit = (i: number) => `<path d="M${at(i * 30, 178).join(' ')}A178 178 0 0 0 ${at(i * 30 + 30, 178).join(' ')}L${at(i * 30 + 30, 128).join(' ')}A128 128 0 0 1 ${at(i * 30, 128).join(' ')}Z" fill="transparent"/>`
  // A name goes to the right of its disc, or where there's room: left of it near the right edge, above it at the bottom.
  const label = (p: [number, number], w: [string, string?], k: 'sun' | 'moon', color: string) => p[0] > 220 ? text(p[0] - 28, p[1] + (w[1] ? -1 : 9), w, color, ' text-anchor="end"')
    : p[1] > 250 ? text(p[0], p[1] - (w[1] ? 48 : 30), w, color, ' text-anchor="middle"') : text(p[0] + 28, p[1] + (k === 'sun' ? 4 : -1), w, color)
  const text = (x: number, y: number, [name, meaning]: [string, string?], color: string, middle = '') =>
    `<text x="${f(x)}" y="${f(y)}"${middle} font-size="${meaning ? 20 : 26}" font-weight="700" fill="${color}">${name}</text>${meaning ? `<text x="${f(x)}" y="${f(y + 20)}"${middle} font-size="17" fill="#E6E9F5">${meaning}</text>` : ''}`
  let s = `<circle cx="${C}" cy="${C}" r="${EDGE}" fill="#1B2144"/>`
  if (o.ring || month) SIGN_NAMES.forEach((name, i) => {
    const on = lit.includes(i)
    s += (on ? wedge(i) : `<path d="M${at(i * 30, R).join(' ')}L${at(i * 30, EDGE).join(' ')}" stroke="#3B447C" stroke-width="1.5"/>`) + glyph(name.toLowerCase(), mid(i), 21, on ? INK : '#A3AACB')
  })
  s += `<circle cx="${C}" cy="${C}" r="${R}" fill="#141935"/>${month ? '' : `<path d="M${C - R} ${C}A${R} ${R} 0 0 1 ${C + R} ${C}Z" fill="#2A3568"/>`}`
  if (o.sky) s += text(C, 112, ['The sky you can see'], '#EEF0FA', ' text-anchor="middle"') + text(C, 252, ['Hidden below you'], '#A3AACB', ' text-anchor="middle"')
  if (o.line) s += `<path d="M6 ${C}H354" stroke="${RISE}" stroke-width="3"/>`
  if (o.you) s += `<circle cx="${C}" cy="${C}" r="21" fill="#EEF0FA"/><text x="${C}" y="186" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">You</text>`
  if (o.signs) for (const k of show) { const i = Math.floor(lon[k] / 30); s += `<g${dim(k)}>${wedge(i)}${glyph(SIGN_NAMES[i].toLowerCase(), mid(i), 24, INK)}</g>` }
  if (o.tap) s += SIGN_NAMES.map((name, i) => `<g data-sign="${i}" role="button" tabindex="0" aria-label="${name}">${hit(i)}</g>`).join('')
  for (const k of ['moon', 'sun'] as const) {
    if (!show.includes(k)) continue
    const p = at(lon[k], 112), w = o.words?.[k], color = k === 'sun' ? DISC.SUN : DISC.MOON
    s += `<g data-point="${k}"${dim(k)}><circle cx="${p[0]}" cy="${p[1]}" r="20" fill="${color}"/>${glyph(k, p, 27, INK)}${w ? label(p, w, k, color) : ''}</g>`
  }
  if (o.aim) s += `<path d="M${at(lon[o.aim], o.aim === 'rising' ? 150 : 134).join(' ')}L${at(lon[o.aim], 177).join(' ')}" stroke="#fff" stroke-width="4" stroke-linecap="round" pointer-events="none"/>`
  if (show.includes('rising')) {
    const w = o.words?.rising
    s += `<g data-point="rising"${dim('rising')}><circle cx="${C - R}" cy="${C}" r="26" fill="transparent"/><circle cx="${C - R}" cy="${C}" r="11" fill="${RISE}" stroke="#0F1328" stroke-width="3"/>${w ? text(62, w[1] ? 207 : 212, w, RISE) : ''}</g>`
  }
  return `<svg viewBox="0 0 360 360" role="${o.tap ? 'group' : 'img'}" aria-label="${o.alt}">${s}</svg>`
}
