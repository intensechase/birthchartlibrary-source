import { existsSync } from 'fs'
import { COURSE, ELEMENTS, MODES, THREE, ZENDAYA, coursePic, moonSign, readHash, signAtTime, signBoth, signSays, stepHash, sunSays } from '@/lib/course-steps'
import { BORN } from '@/lib/day-sky'
import { SKIES } from '@/lib/practice-basics'
import { SIGN_ENTRIES } from '@/lib/redesign/signs-hub'
import { BODIES, houseOf } from '@/lib/birth-sky'
import { HANKS } from '@/lib/read-chart'
import { ASPECTS as INFO } from '@/lib/interpretations/aspects'
import { CARDS, GROUPS, TOPICS } from '@/lib/start-page'
import { LEVELS } from '@/lib/learn-path'

describe('the course on /start', () => {
  it('has twelve lessons, each tied to a real lesson page', () => {
    const pages = LEVELS.flatMap(l => l.lessons.map(x => x.href))
    expect(COURSE).toHaveLength(12)
    COURSE.forEach(l => expect(pages).toContain(l.href))
  })
  it('tells the truth about Frida Kahlo\u2019s day', () => {
    expect([0, 1, 2].map(p => signAtTime(BORN, p as 0 | 1 | 2))).toEqual(['Cancer', 'Taurus', 'Leo'])
    expect([signAtTime(12), signAtTime(36)]).toEqual(['Cancer', 'Capricorn'])
    for (let t = 0; t < 48; t++) expect(signAtTime(t, 0)).toBe('Cancer')
  })
  it('tells the truth about the Moon\u2019s month', () => {
    expect([moonSign(0), moonSign(1), moonSign(27)]).toEqual(['Taurus', 'Gemini', 'Taurus'])
    expect(new Set(Array.from({ length: 109 }, (_, i) => moonSign(i / 4))).size).toBe(12)
    expect(coursePic({ day: 14, show: ['sun', 'moon'], alt: '' })).not.toMatch(/NaN|undefined/)
  })
  it('asks for the signs Zendaya really has', () => {
    expect(ZENDAYA).toEqual([SKIES.zendaya.sun, SKIES.zendaya.moon, SKIES.zendaya.asc])
    const finds = COURSE.flatMap(l => l.steps ?? []).flatMap(s => s.find ? [s.find] : [])
    expect(finds.map(x => x.right)).toEqual(finds.map(x => Math.floor(ZENDAYA[['sun', 'moon', 'rising'].indexOf(x.point)] / 30)))
    expect(finds).toHaveLength(3)
  })
  it('sorts the twelve signs the way the full page does', () => {
    for (const [kinds, n] of [[ELEMENTS, 3], [MODES, 4]] as const) {
      kinds.forEach(k => expect(k.signs).toHaveLength(n))
      expect(kinds.flatMap(k => k.signs).sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i))
    }
    // The course line has the Oxford comma; the page's words are on hold.
    SIGN_ENTRIES.forEach((e, i) => expect(`${signBoth(i)}. ${signSays(i)}`.replace('fixes, and', 'fixes and')).toBe(e.line))
  })
  it('says true things about Frida Kahlo\u2019s chart', () => {
    const at = Object.fromEntries(BODIES.map(b => [b.id, b.lon])), sign = (id: string) => Math.floor(at[id] / 30)
    const apart = (a: string, b: string) => { const d = Math.abs(at[a] - at[b]) % 360; return d > 180 ? 360 - d : d }
    expect([sign('MERCURY'), sign('MOON'), houseOf(at.MOON), houseOf(at.MARS)]).toEqual([4, 1, 10, 5])
    expect(BODIES.filter(b => Math.floor(b.lon / 30) === 3).map(b => b.id)).toEqual(['SUN', 'JUPITER', 'NEPTUNE'])
    expect(['SUN', 'JUPITER', 'NEPTUNE'].map(id => houseOf(at[id]))).toEqual([11, 11, 11])
    expect(Math.abs(apart('MOON', 'SATURN') - 60)).toBeLessThan(INFO.sextile.orb)
    // Sun opposite Mars is the closest of all her aspects.
    const ids = BODIES.map(b => b.id), off = (a: string, b: string) => Math.min(...[0, 60, 90, 120, 180].map(x => Math.abs(apart(a, b) - x)))
    const all = ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b, off(a, b)] as [string, string, number])).sort((x, y) => x[2] - y[2])
    expect(all[0].slice(0, 2)).toEqual(['SUN', 'MARS'])
  })
  it('puts Tom Hanks\u2019s planets where the lesson says', () => {
    const house = (lon: number) => HANKS.cusps.findIndex((c, h) => h > 0 && (lon - c + 360) % 360 < (HANKS.cusps[h % 12 + 1] - c + 360) % 360)
    expect(['SUN', 'MERCURY', 'VENUS'].map(id => house(HANKS.place[id][0]))).toEqual([10, 10, 10])
    expect([HANKS.place.SUN[0], HANKS.place.MOON[0], HANKS.asc].map(x => Math.floor(x / 30))).toEqual([3, 4, 5])
  })
  it('follows the Sun through the day', () => {
    expect([0, 24, 30, 6].map(sunSays)).toEqual(['Midnight', 'Noon', 'Afternoon', 'Night'])
    const day = Array.from({ length: 48 }, (_, t) => sunSays(t)).filter((x, i, a) => x !== a[i - 1])
    expect(day).toEqual(['Midnight', 'Night', 'Sunrise', 'Morning', 'Noon', 'Afternoon', 'Sunset', 'Night', 'Midnight'])
  })
  it('shows every page on the learning path once, as a lesson or under a topic', () => {
    const shown = [...COURSE.map(l => l.href), ...TOPICS.flatMap(t => t.pages.map(p => p.href))]
    expect(new Set(shown).size).toBe(shown.length)
    LEVELS.flatMap(l => l.lessons).forEach(x => expect(shown).toContain(x.href))
    expect(CARDS).toHaveLength(COURSE.length)
    expect(GROUPS.map(g => [g.from, g.to])).toEqual([[0, 5], [5, 10], [10, 12]])
  })
  it('opens only screens that exist', () => {
    COURSE.forEach((l, i) => l.steps?.forEach((_, s) => expect(readHash('#' + stepHash(i, s))).toEqual([i, s])))
    for (const h of ['', '#path', '#7.9', '#1.9', '#0.1', '#99.1']) expect(readHash(h)).toBeNull()
  })
  it('draws every picture, and every question has a right answer', () => {
    expect(coursePic(THREE)).toContain('what you need')
    COURSE.flatMap(l => l.steps ?? []).forEach(s => { expect(coursePic(s.pic)).not.toMatch(/NaN|undefined/); if (s.ask) expect(s.ask.options[s.ask.right]).toBeTruthy() })
    expect(existsSync('public/icons.svg')).toBe(true)
  })
})
