// The course on /start (owner yes 1/1/2027): twelve short lessons, one idea per screen. All twelve are here. The 47 lesson pages stay as the library behind it
// (lib/learn-path.ts). Pictures are Frida Kahlo's sky from the site's own engine (lib/day-sky.ts); lesson 5 is Zendaya's, and lesson 6 is the twelve signs alone.
import { DISC, ELEMENT_OF, GROUP_COLOR, HOUSE_KEYS, MODE_OF, SIGN_NAMES } from '@/lib/redesign/astro'
import { BORN, DAY, clockAt } from '@/lib/day-sky'
import { FRIDA, HANKS, courseChart, type Lit, type StillChart } from '@/lib/read-chart'
import { dateAt, moonAt, signOf, sunAt } from '@/lib/moon-month'

export type Point = 'sun' | 'moon' | 'rising'
type Words = Partial<Record<Point, [name: string, meaning?: string]>>
export interface Pic {
  alt: string
  at?: number        // half hours after midnight on her birthday; left out, the time she was born
  day?: number       // days after her birth: the month picture, with the Moon's sign lit and no horizon
  her?: boolean      // Zendaya's chart instead of Frida's
  chart?: StillChart; light?: Partial<Lit>; touch?: 'planet' | 'house'   // a whole chart, with parts lit (lib/read-chart.ts)
  corners?: number | 'all' | 'named'   // the four points: one lit, all, or all with what they mean
  top?: string       // a planet at the top of the corners picture
  apart?: number | null   // two planets this many degrees apart
  plain?: boolean    // the ring of signs alone, Aries at the left
  mid?: [name: string, says: string, color?: string]   // in the middle of a plain ring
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
/** A button that changes the picture and says something. */
export interface Pick { name: string; lead?: string; say: string; pic: Partial<Pic> }
export interface Step {
  h: string
  p?: string
  pic: Pic
  ask?: { options: string[]; right: number; yes: [lead: string, rest: string]; no: string; hot?: Point }
  /** Find it on the chart: tap the sign this point is in. */
  find?: { point: Point; right: number; yes: [lead: string, rest: string]; how: string }
  picks?: Pick[]
  /** What a tapped planet or house says. */
  parts?: Record<string, [lead: string, rest: string]>
  do?: 'three' | 'slide' | 'sun' | 'month' | 'element' | 'mode' | 'sign' | 'chart'
}
export interface CourseLesson { title: string; href: string; steps?: Step[] }

export const POINTS: Point[] = ['sun', 'moon', 'rising']
export const MEANING: Record<Point, [string, string]> = {
  sun: ['Sun', 'who you\u2019re aiming to be'], moon: ['Moon', 'what you need'], rising: ['Rising', 'how you come across'],
}
const NAMES: Words = { sun: ['Sun'], moon: ['Moon'], rising: ['Rising'] }
export const THREE: Pic = { show: POINTS, words: MEANING, alt: 'Sun: who you\u2019re aiming to be. Moon: what you need. Rising: how you come across.' }
export const PLAIN_THREE: Pic = { show: POINTS, words: NAMES, alt: 'The Sun and the Moon in the sky, and the rising point on the left.' }
export const THREE_SIGNS: Pic = { ...PLAIN_THREE, signs: true, alt: 'Frida Kahlo\u2019s Sun in Cancer, Moon in Taurus, and Leo rising.' }

/** Zendaya, September 1, 1996, 6:01 p.m., rated AA: the same numbers as lib/practice-basics.ts, which a script checks. */
export const ZENDAYA: [sun: number, moon: number, rising: number] = [159.83, 37.13, 307.17]
const HERS: Pic = { her: true, ring: true, tap: true, show: POINTS, words: NAMES, lit: [], alt: 'Zendaya\u2019s chart. Tap a sign on the edge.' }

const listed = (signs: number[]) => signs.map(i => SIGN_NAMES[i]).join(', ').replace(/, (\w+)$/, ', and $1')
const signsOf = (of: Record<string, string>, what: string) => SIGN_NAMES.flatMap((s, i) => of[s] === what ? [i] : [])
export interface Kind { name: string; does: string; signs: number[]; say: string; color: string }
/** What a sign is made of, and how it moves: the two questions of lesson 6. */
export const ELEMENTS: Kind[] = [['Fire', 'acts'], ['Earth', 'builds'], ['Air', 'thinks and talks'], ['Water', 'feels']].map(([name, does]) => {
  const signs = signsOf(ELEMENT_OF, name)
  return { name, does, signs, say: `The ${name.toLowerCase()} signs are ${listed(signs)}.`, color: GROUP_COLOR[name] }
})
export const MODES: Kind[] = [['Cardinal', 'Starts', 'start things'], ['Fixed', 'Holds', 'hold on'], ['Mutable', 'Adapts', 'adapt']].map(([mode, name, they]) => {
  const signs = signsOf(MODE_OF, mode)
  return { name, does: '', signs, say: `${listed(signs)} ${they}.`, color: '#EEF0FA' }
})
const SAYS = ['First sign, first in line, first to find out what happens next.', 'Slow to start, slower to let go.', 'Two of everything, and both of them talking.',
  'It moves first, and usually to protect what is its own.', 'A steady light that would like to be seen.', 'The sign that sorts, fixes, and files.',
  'It opens the conversation and wants it to come out even.', 'Deep, still, and in no hurry to tell you anything.', 'Always aiming at the next horizon.',
  'It begins the climb in midwinter and keeps going.', 'An idea it will not let go of.', 'It takes the shape of whatever holds it.']
/** "Fire that starts", and the line from the full page (lib/redesign/signs-hub.ts). */
export const signBoth = (i: number) => `${ELEMENT_OF[SIGN_NAMES[i]]} that ${MODES.find(m => m.signs.includes(i))!.name.toLowerCase()}`
export const signSays = (i: number) => SAYS[i]
export const signMid = (i: number): Partial<Pic> => ({ lit: [i], mid: [SIGN_NAMES[i], signBoth(i).toLowerCase(), signColor(SIGN_NAMES[i])] })
const FRIDAS: Pic = { chart: FRIDA, alt: 'Frida Kahlo\u2019s birth chart.' }, HANKSS: Pic = { chart: HANKS, alt: 'Tom Hanks\u2019s birth chart.' }
const CORNERS: Pic = { corners: 'all', alt: 'A chart with a point at the left, top, right, and bottom.' }
// The first lines of the full page (lib/redesign/planets-hub.ts), shortened.
const PLANET_SAYS: Step['parts'] = {
  SUN: ['Sun.', 'Who you\u2019re aiming to be.'], MOON: ['Moon.', 'What you need, and what you do without thinking.'], MERCURY: ['Mercury.', 'How you think, talk, and write.'],
  VENUS: ['Venus.', 'What you love, and how you go about getting it.'], MARS: ['Mars.', 'The push. What you fight for, and how.'], JUPITER: ['Jupiter.', 'More, of whatever it touches.'],
  SATURN: ['Saturn.', 'Rules, limits, and growing up.'], URANUS: ['Uranus.', 'The thing that breaks the pattern.'], NEPTUNE: ['Neptune.', 'Dreams, and what you can\u2019t quite see.'], PLUTO: ['Pluto.', 'What has to end so something else can start.'],
}
const nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
const HOUSE_SAYS: Step['parts'] = Object.fromEntries(HOUSE_KEYS.flatMap((k, i) => i ? [[i, [`${nth(i)} house.`, `${k[0].toUpperCase()}${k.slice(1).replace(/, ([^,]+)$/, ', and $1')}.`]]] : []))
export const ANGLES: Pick[] = ([['Left', 'How you come across.', 'This is your rising sign.'], ['Top', 'Your public life.', 'Astrologers call it the Midheaven.'], ['Right', 'Your partners.', 'It\u2019s called the Descendant.'], ['Bottom', 'Your home and family.', 'It\u2019s called the IC.']])
  .map(([name, lead, say], i) => ({ name, lead, say, pic: { corners: i } }))
export const ASPECTS: Pick[] = ([[0, 'Conjunction.', 'They act as one. Easy or hard depends on the two.'], [60, 'Sextile, easy.', 'A helping hand, if you take it.'], [90, 'Square, hard.', 'They get in each other\u2019s way.'], [120, 'Trine, easy.', 'They work together without being asked.'], [180, 'Opposition, hard.', 'A tug of war.']] as [number, string, string][])
  .map(([n, lead, say]) => ({ name: `${n}\u00b0`, lead, say, pic: { apart: n } }))
const RING: Pic = { ring: true, plain: true, lit: [], alt: 'The twelve signs in a ring.' }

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
  { title: 'The twelve signs', href: '/zodiac-signs', steps: [
    { h: 'What is a sign made of?', p: 'Every sign is fire, earth, air, or water. Tap each one.', pic: RING, do: 'element' },
    { h: 'How does it move?', p: 'Some signs start things, some hold on, and some adapt. Tap each one.', pic: RING, do: 'mode' },
    { h: 'Put the two together', p: 'Aries is fire that starts. Leo is fire too, but it holds on. Which sounds more like Leo?', pic: { ...RING, lit: [4], mid: ['Leo', 'fire that holds', GROUP_COLOR.Fire], alt: 'Leo: fire that holds.' },
      ask: { options: ['Loyal for years', 'On to the next thing'], right: 0, yes: ['Yes, loyal for years.', 'Leo is warm, and it stays.'], no: 'That\u2019s closer to Sagittarius, fire that adapts. Leo is warm, and it stays.' } },
    { h: 'Now tap your own sign', p: 'Don\u2019t know which it is? Tap around.', pic: { ...RING, tap: true, alt: 'The twelve signs. Tap one.' }, do: 'sign' },
  ] },
  { title: 'The planets', href: '/astrology-planets', steps: [
    { h: 'Ten planets, ten jobs', p: 'In astrology the Sun and Moon count too. Tap each one.', pic: { ...FRIDAS, light: { planets: Object.keys(FRIDA.place) }, touch: 'planet' }, parts: PLANET_SAYS },
    { h: 'The planet is who, the sign is how', p: 'Mercury is how you think and talk. Frida\u2019s was in Leo, so hers is read as warm and proud.', pic: { ...FRIDAS, light: { planets: ['MERCURY'], signs: ['Leo'] }, alt: 'Frida Kahlo\u2019s Mercury in Leo.' } },
    { h: 'Which planet would you look at?', p: 'You want to know what someone fights for, and how.', pic: { ...FRIDAS, light: { planets: ['VENUS', 'MARS', 'SATURN'] } },
      ask: { options: ['Venus', 'Mars', 'Saturn'], right: 1, yes: ['Yes, Mars.', 'It\u2019s the push.'], no: 'Not that one. Venus is what you love, and Saturn is rules and limits. Mars is the push.' } },
    { h: 'Start with these five', p: 'The Sun, Moon, Mercury, Venus, and Mars say the most about you. The rest are slower, so people your age often share them.', pic: { ...FRIDAS, light: { planets: ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS'] }, alt: 'Frida Kahlo\u2019s Sun, Moon, Mercury, Venus, and Mars.' } },
  ] },
  { title: 'The houses', href: '/astrology-houses', steps: [
    { h: 'Houses are parts of your life', p: 'There are twelve, and each one covers something. Tap a number.', pic: { ...FRIDAS, light: { houses: true }, touch: 'house' }, parts: HOUSE_SAYS },
    { h: 'The house tells you where', p: 'Frida\u2019s Moon was in Taurus, in the 10th house. The Moon is what she needs, Taurus is steady, and the 10th house is career.', pic: { ...FRIDAS, light: { planets: ['MOON'], signs: ['Taurus'], house: 10 }, alt: 'Frida Kahlo\u2019s Moon in Taurus, in the 10th house.' } },
    { h: 'Where does Mars go?', p: 'Mars is the push. Frida\u2019s was in the 5th house. Where would it show up?', pic: { ...FRIDAS, light: { planets: ['MARS'], house: 5 }, alt: 'Frida Kahlo\u2019s Mars in the 5th house.' },
      ask: { options: ['Making art', 'Saving money'], right: 0, yes: ['Yes, making art.', 'The 5th house is creativity, romance, and play.'], no: 'Money is the 2nd house. The 5th is creativity, romance, and play, so making art fits better.' } },
    { h: 'Some of yours will be empty', p: 'There are more houses than planets, so everyone has a few. You\u2019ll need your birth time to see your houses.', pic: { ...FRIDAS, light: { planets: Object.keys(FRIDA.place), houses: true }, alt: 'Frida Kahlo\u2019s ten planets in her twelve houses.' }, do: 'chart' },
  ] },
  { title: 'The four angles', href: '/learn/angles', steps: [
    { h: 'Four points stand out', p: 'They\u2019re the left, top, right, and bottom of your chart. Tap each one.', pic: CORNERS, picks: ANGLES },
    { h: 'The Sun crosses all four', p: 'Every day it comes up on the left, goes over the top, and sets on the right.', pic: { ...CORNERS, show: ['sun'] }, do: 'sun' },
    { h: 'A planet right at the top', p: 'Mercury is how you think and talk. Robin Williams had his at the very top. Which part of his life is that?', pic: { ...CORNERS, top: 'mercury', alt: 'Mercury at the top of the chart.' },
      ask: { options: ['Home', 'Public life', 'Partners'], right: 1, yes: ['Yes, public life.', 'He was a comedian, so he talked for a living.'], no: 'Home is at the bottom, and partners are on the right. The top is public life.' } },
    { h: 'Look for planets near them', p: 'A planet close to one of them is read as one of the loudest in the chart. You\u2019ll need your birth time to find them.', pic: { ...CORNERS, corners: 'named', alt: 'Left: how you come across. Top: public life. Right: partners. Bottom: home.' }, do: 'chart' },
  ] },
  { title: 'Aspects', href: '/astrology-aspects', steps: [
    { h: 'Planets can help or argue', p: 'The angle between two planets is called an aspect. Tap each kind.', pic: { ...FRIDAS, light: {} }, picks: [
      { name: 'Easy', say: 'Frida\u2019s Moon and Saturn get along. They cooperate.', pic: { light: { planets: ['MOON', 'SATURN'], line: ['MOON', 'SATURN', 'easy'] } } },
      { name: 'Hard', say: 'Frida\u2019s Sun and Mars face each other. They pull against each other.', pic: { light: { planets: ['SUN', 'MARS'], line: ['SUN', 'MARS', 'hard'] } } },
    ] },
    { h: 'Five angles count', p: 'It depends how far apart they are. Tap each number.', pic: { apart: null, alt: 'Two planets in a circle.' }, picks: ASPECTS },
    { h: 'Frida\u2019s Sun and Mars', p: 'They\u2019re 180 degrees apart. The Sun is who you\u2019re aiming to be, and Mars is the push. Is that easy or hard?', pic: { ...FRIDAS, light: { planets: ['SUN', 'MARS'], line: ['SUN', 'MARS', 'hard'] }, alt: 'A line across the chart from Frida Kahlo\u2019s Sun to her Mars.' },
      ask: { options: ['Easy', 'Hard'], right: 1, yes: ['Yes, hard.', 'It\u2019s a tug of war, and you learn to make room for both.'], no: 'This one\u2019s hard. At 180 degrees it\u2019s a tug of war, and you learn to make room for both.' } },
    { h: 'Hard isn\u2019t bad', p: 'Easy aspects are comfortable. Hard ones have more push in them. Most charts have some of each.', pic: { ...FRIDAS, light: { planets: ['SUN', 'MARS'], line: ['SUN', 'MARS', 'hard'] }, alt: 'A line across the chart from Frida Kahlo\u2019s Sun to her Mars.' }, do: 'chart' },
  ] },
  { title: 'How to read a chart', href: '/blog/how-to-read-your-birth-chart', steps: [
    { h: 'Read it in this order', p: 'You know all the parts now. Tap each step.', pic: { ...FRIDAS, light: {} }, picks: [
      { name: '1', lead: 'The Big Three.', say: 'Sun in Cancer, Moon in Taurus, and Leo rising.', pic: { light: { planets: ['SUN', 'MOON'], signs: ['Cancer', 'Taurus', 'Leo'], rising: true } } },
      { name: '2', lead: 'Planets near the four points.', say: 'Her Moon is near the top.', pic: { light: { planets: ['MOON'], house: 10 } } },
      { name: '3', lead: 'The closest aspect.', say: 'Her Sun is right across from Mars.', pic: { light: { planets: ['SUN', 'MARS'], line: ['SUN', 'MARS', 'hard'] } } },
      { name: '4', lead: 'What repeats.', say: 'She has three planets in Cancer.', pic: { light: { planets: ['SUN', 'JUPITER', 'NEPTUNE'], signs: ['Cancer'] } } },
    ] },
    { h: 'Listen for repeats', p: 'One thing in a chart is a detail. When two or three say the same, that\u2019s a main theme.', pic: { ...FRIDAS, light: { planets: ['SUN', 'JUPITER', 'NEPTUNE'], signs: ['Cancer'], house: 11 }, alt: 'Frida Kahlo\u2019s Sun, Jupiter, and Neptune, all in Cancer.' } },
    { h: 'What\u2019s Frida\u2019s theme?', p: 'Three planets in Cancer. Which one fits?', pic: { ...FRIDAS, light: { planets: ['SUN', 'JUPITER', 'NEPTUNE'], signs: ['Cancer'] }, alt: 'Frida Kahlo\u2019s three planets in Cancer.' },
      ask: { options: ['Caring for her own', 'Keeping it cool'], right: 0, yes: ['Yes, caring for her own.', 'Cancer is caring and protective, and she has it three times.'], no: 'Cancer is caring and protective, and she has it three times. Caring for her own fits better.' } },
    { h: 'Four steps, and you can stop', p: 'The Big Three, the four points, the closest aspect, and what repeats. Try them on yours.', pic: { ...FRIDAS, light: { planets: ['SUN', 'MOON'], signs: ['Cancer', 'Taurus', 'Leo'], rising: true }, alt: 'Frida Kahlo\u2019s Big Three.' }, do: 'chart' },
  ] },
  { title: 'Read a chart with me', href: '/learn/read-a-chart', steps: [
    { h: '1. Tom Hanks\u2019s Big Three', p: 'Sun in Cancer, Moon in Leo, and Virgo rising. Which one do people see first?', pic: { ...HANKSS, light: { planets: ['SUN', 'MOON'], signs: ['Cancer', 'Leo', 'Virgo'], rising: true }, alt: 'Tom Hanks\u2019s Sun in Cancer, Moon in Leo, and Virgo rising.' },
      ask: { options: ['Cancer', 'Leo', 'Virgo'], right: 2, yes: ['Yes, Virgo.', 'It\u2019s his rising sign: careful and exact.'], no: 'People see the rising sign first. His is Virgo, careful and exact.' } },
    { h: '2. Near the four points', p: 'Venus is love and charm, and his is right by the top. Where would people see it?', pic: { ...HANKSS, light: { planets: ['VENUS'], house: 10 }, alt: 'Tom Hanks\u2019s Venus near the top of his chart.' },
      ask: { options: ['In public', 'At home'], right: 0, yes: ['Yes, in public.', 'The top is public life, so people see the charm.'], no: 'Home is at the bottom. The top is public life, so people see the charm.' } },
    { h: '3. The closest aspect', p: 'His Sun and Mars are 120 degrees apart. Is that easy or hard?', pic: { ...HANKSS, light: { planets: ['SUN', 'MARS'], line: ['SUN', 'MARS', 'easy'] }, alt: 'A line joining Tom Hanks\u2019s Sun and Mars.' },
      ask: { options: ['Easy', 'Hard'], right: 0, yes: ['Yes, easy.', 'Who he\u2019s aiming to be and his push work together.'], no: 'At 120 degrees it\u2019s easy. Who he\u2019s aiming to be and his push work together.' } },
    { h: '4. What repeats', p: 'His Sun, Mercury, and Venus are all in the 10th house. What\u2019s the theme?', pic: { ...HANKSS, light: { planets: ['SUN', 'MERCURY', 'VENUS'], house: 10 }, alt: 'Tom Hanks\u2019s Sun, Mercury, and Venus in the 10th house.' },
      ask: { options: ['Career', 'Money', 'Travel'], right: 0, yes: ['Yes, career.', 'It comes up three times.'], no: 'Money is the 2nd house, and travel is the 9th. The 10th is career, three times over.' } },
    { h: 'You read a whole chart', p: 'Careful at first, caring underneath, and a lot of it out in public. Now read yours.', pic: { ...HANKSS, light: { planets: ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS'], signs: ['Cancer', 'Leo', 'Virgo'], house: 10, rising: true }, alt: 'Tom Hanks\u2019s chart with the parts you read lit up.' }, do: 'chart' },
  ] },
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
/** Where the Sun is in the day, from how far it is from the four points. */
export function sunSays(t: number): string {
  const a = (((180 + DAY[t][0] - DAY[t][2]) % 360) + 360) % 360, near = (x: number) => Math.abs(((a - x + 540) % 360) - 180) < 9
  return near(180) ? 'Sunrise' : near(90) ? 'Noon' : near(0) ? 'Sunset' : near(270) ? 'Midnight' : a < 90 ? 'Afternoon' : a < 180 ? 'Morning' : 'Night'
}
export const slideAlt = (t: number) => `${clockAt(t)}: ${signAtTime(t)} is rising.`

export function coursePic(o: Pic): string {
  if (o.chart) return courseChart(o.chart, o.light ?? {}, o.alt, o.touch)
  const month = o.day !== undefined, [sun, moon, asc] = month ? [sunAt(o.day!), moonAt(o.day!) % 360, 0] : o.plain ? [0, 0, 0] : o.her ? ZENDAYA : DAY[o.at ?? BORN], lit = o.lit ?? [Math.floor((month ? moon : asc) / 30)], lon = { sun, moon, rising: asc }, show = o.show ?? []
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
  s += `<circle cx="${C}" cy="${C}" r="${R}" fill="#141935"/>${month || o.plain || o.apart !== undefined ? '' : `<path d="M${C - R} ${C}A${R} ${R} 0 0 1 ${C + R} ${C}Z" fill="#2A3568"/>`}`
  if (o.mid) s += `<text x="${C}" y="${o.mid[1] ? 178 : 190}" text-anchor="middle" font-size="34" font-weight="700" fill="${o.mid[2] ?? '#EEF0FA'}">${o.mid[0]}</text>${o.mid[1] ? `<text x="${C}" y="208" text-anchor="middle" font-size="21" fill="#E6E9F5">${o.mid[1]}</text>` : ''}`
  if (o.sky) s += text(C, 112, ['The sky you can see'], '#EEF0FA', ' text-anchor="middle"') + text(C, 252, ['Hidden below you'], '#A3AACB', ' text-anchor="middle"')
  if (o.line) s += `<path d="M6 ${C}H354" stroke="${RISE}" stroke-width="3"/>`
  if (o.corners !== undefined) {
    s += `<path d="M${C - R} ${C}H${C + R}M${C} ${C - R}V${C + R}" stroke="#5B66A8" stroke-width="2"/>`
    const mean = ['You', 'Public life', 'Partners', 'Home'], spots: [number, number, number, number, string][] = [[C - R, C, 60, 208, 'start'], [C, C - R, C, 84, 'middle'], [C + R, C, 300, 208, 'end'], [C, C + R, C, 288, 'middle']]
    spots.forEach(([x, y, tx, ty, anchor], i) => {
      const on = o.corners === 'all' || o.corners === 'named' || o.corners === i
      if (!(o.top && i === 1)) s += `<circle cx="${x}" cy="${y}" r="${o.corners === i ? 17 : 12}" fill="${on ? RISE : '#3B447C'}" stroke="#0F1328" stroke-width="3"/>`
      if (o.corners === i || o.corners === 'named') s += `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="24" font-weight="700" fill="${RISE}" stroke="${ty < C ? '#2A3568' : '#141935'}" stroke-width="7" paint-order="stroke">${mean[i]}</text>`
    })
    if (o.top) s += `<circle cx="${C}" cy="${C - R}" r="25" fill="${DISC[o.top.toUpperCase()]}" stroke="#0F1328" stroke-width="3"/>${glyph(o.top, [C, C - R], 33, INK)}`
  }
  if (o.apart !== undefined) {
    const n = o.apart ?? 90, spot = (d: number): [number, number] => { const a = (90 + d) * Math.PI / 180; return [f(C + 108 * Math.cos(a)), f(C - 108 * Math.sin(a))] }
    const two = [spot(n ? n / 2 : 10), spot(n ? -n / 2 : -10)], tone = o.apart === null ? '#5B66A8' : n === 60 || n === 120 ? '#5b8def' : n ? '#e2685d' : RISE
    s += `<path d="M${two[0].join(' ')}L${C} ${C}L${two[1].join(' ')}" fill="none" stroke="${tone}" stroke-width="5" stroke-linejoin="round"${tone === '#e2685d' ? ' stroke-dasharray="11 8"' : ''}/>`
    two.forEach((p, i) => { const id = i ? 'mars' : 'venus'; s += `<circle cx="${p[0]}" cy="${p[1]}" r="21" fill="${DISC[id.toUpperCase()]}"/>${glyph(id, p, 28, INK)}` })
  }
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
