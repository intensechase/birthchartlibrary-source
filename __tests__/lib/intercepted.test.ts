import { EQUATOR, EXAMPLE, holds, signOf, skipped, starts } from '@/lib/intercepted'
import { decorate } from '@/lib/blog/lesson-decor'

// Lesson 28: the picture has to match the article's worked example.
test('28 Aries rising, 2 Gemini on the 2nd; Taurus and Scorpio skipped, Gemini and Sagittarius twice', () => {
  expect([signOf(EXAMPLE[1]), Math.round(EXAMPLE[1] % 30)]).toEqual([0, 28])
  expect([signOf(EXAMPLE[2]), Math.round(EXAMPLE[2] % 30)]).toEqual([2, 2])
  expect(skipped(EXAMPLE)).toEqual([1, 7])
  expect([holds(EXAMPLE, 1), holds(EXAMPLE, 7)]).toEqual([1, 7])
  expect(starts(EXAMPLE).flatMap((n, s) => (n === 2 ? [s] : []))).toEqual([2, 8])
  expect(skipped(EQUATOR)).toEqual([])
})
test('headings are added only while the article has none', () => {
  const slug = 'intercepted-signs-in-birth-chart'
  expect(decorate(slug, '<p>The zodiac is twelve equal signs of 30 degrees.</p>')).toContain('<h2>Why it happens</h2>')
  expect(decorate(slug, '<h2>Mine</h2><p>The zodiac is twelve equal signs of 30 degrees.</p>')).not.toContain('Why it happens')
})
