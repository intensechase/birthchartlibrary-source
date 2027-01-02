import { existsSync } from 'fs'
import { COURSE, THREE, ZENDAYA, coursePic, moonSign, readHash, signAtTime, stepHash } from '@/lib/course-steps'
import { BORN } from '@/lib/day-sky'
import { SKIES } from '@/lib/practice-basics'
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
  it('opens only screens that exist', () => {
    COURSE.forEach((l, i) => l.steps?.forEach((_, s) => expect(readHash('#' + stepHash(i, s))).toEqual([i, s])))
    for (const h of ['', '#path', '#6.1', '#1.9', '#0.1', '#99.1']) expect(readHash(h)).toBeNull()
  })
  it('draws every picture, and every question has a right answer', () => {
    expect(coursePic(THREE)).toContain('what you need')
    COURSE.flatMap(l => l.steps ?? []).forEach(s => { expect(coursePic(s.pic)).not.toMatch(/NaN|undefined/); if (s.ask) expect(s.ask.options[s.ask.right]).toBeTruthy() })
    expect(existsSync('public/icons.svg')).toBe(true)
  })
})
