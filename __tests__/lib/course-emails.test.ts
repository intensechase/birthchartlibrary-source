import { COURSE, readHash, stepHash } from '@/lib/course-steps'
import { COURSE_PAGES, courseAt } from '@/lib/learn-path'
import { exportedTexts } from '../../scripts/content/site-texts-file'
// The words live in site_texts (kind 'course-email'); content/site-texts.json is their git copy.
const EMAILS = exportedTexts('course-email') as Record<string, string[]>

// The email course (lib/course.ts) sends COURSE in order, and each email's button opens that lesson on /start.
describe('course emails', () => {
  it('has the same twelve lessons on the full pages', () => {
    expect(COURSE_PAGES).toEqual(COURSE.map(({ title, href }) => ({ title, href })))
    expect(courseAt('/rising-signs/?x=1')).toMatchObject({ n: 3, start: '/start#3.1', next: { n: 4 } })
    expect(courseAt('/learn/read-a-chart')!.next).toBeNull()
    expect(courseAt('/blog/how-to-read-transits')).toBeNull()
  })
  it('links to a first screen that exists, for every lesson', () => {
    COURSE.forEach((_, i) => expect(readHash(`#${stepHash(i, 0)}`)).toEqual([i, 0]))
  })
  // A lesson without its email would stop everyone's emails at that lesson.
  it('has an email for every lesson, and no others', () => {
    expect(Object.keys(EMAILS).map(Number).sort((a, b) => a - b)).toEqual(COURSE.map((_, i) => i + 1))
  })
  it('keeps each email short and in house style', () => {
    for (const [n, paras] of Object.entries(EMAILS)) {
      const text = paras.join(' ')
      expect([n, paras.length, /[–—…!]|\.\.\./.test(text), text.split(/\s+/).length <= 80]).toEqual([n, 2, false, true])
    }
  })
})
