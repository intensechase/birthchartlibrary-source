import { CHAPTERS, ENTERS, HOME, LAST, RETURNS, YEARLY, ageAt, chapterAt, lonAt, span, thirtyDays } from '@/lib/progressed-moon'

test('chapters, returns, and positions agree with each other', () => {
  ENTERS.forEach((e, i) => expect(Math.abs(lonAt(e) - 180 - i * 30)).toBeLessThan(0.15))
  RETURNS.forEach((r, i) => { expect(Math.abs(lonAt(r) - HOME - 360 * (i + 1))).toBeLessThan(0.15); expect(chapterAt(r).sign).toBe(5) })
  CHAPTERS.slice(1).forEach(c => expect(c.to - c.from).toBeGreaterThan(1.9))
  expect(YEARLY.length).toBeGreaterThan(LAST)
  for (const a of [0.5, 13.2, 30, 83]) expect(ageAt(lonAt(a))).toBeCloseTo(a, 5)
})
test('at 30 the example is in Libra, and the tiles give the right ages', () => {
  expect([chapterAt(30).sign, span(chapterAt(30)), span(CHAPTERS[0])]).toEqual([6, 'Age 29 to 31', 'Birth to age 2'])
  expect(CHAPTERS.slice(13, 16).map(c => [c.sign, Math.floor(c.from)])).toEqual([[6, 29], [7, 31], [8, 33]])
})
test('the calendar starts on Monday, June 5 and ends on July 5', () => {
  const html = thirtyDays()
  expect(html.match(/<td/g)).toHaveLength(32)
  expect(html.match(/<td class="on">.*?<\/td>/g)).toEqual(['<td class="on"><small>June</small>5</td>', '<td class="on">5</td>'])
})
