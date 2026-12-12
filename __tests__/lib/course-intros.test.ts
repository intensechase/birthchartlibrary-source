import { PATH_LESSONS } from '@/lib/learn-path'
import { exportedTexts } from '../../scripts/content/site-texts-file'
// The intros live in site_texts (kind 'course-intro', 12/12); content/site-texts.json is their git copy.
const COURSE_INTROS = exportedTexts('course-intro') as Record<string, string[]>

// The email course sends lesson N's intro. A lesson
// added to the path without an intro would stop everyone's emails at that lesson.
describe('course intros', () => {
  it('has an intro for every lesson on the path', () => {
    const missing = PATH_LESSONS.filter(l => !COURSE_INTROS[l.href]).map(l => l.href)
    expect(missing).toEqual([])
  })
  it('has no intro for a page that is no longer a lesson', () => {
    const hrefs = new Set(PATH_LESSONS.map(l => l.href))
    expect(Object.keys(COURSE_INTROS).filter(h => !hrefs.has(h))).toEqual([])
  })
  it('keeps each intro short and in house style', () => {
    for (const [href, paras] of Object.entries(COURSE_INTROS)) {
      expect([href, paras.length >= 2 && paras.length <= 3]).toEqual([href, true])
      const text = paras.join(' ')
      expect([href, /[–—…!]|\.\.\./.test(text)]).toEqual([href, false])
      expect([href, text.split(/\s+/).length <= 140]).toEqual([href, true])
    }
  })
})
