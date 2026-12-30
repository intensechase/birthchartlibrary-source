import { DAYS, FRIDA_BOTH, FRIDA_DAY, GAP, KEEPS, bothSigns, dateOf, dayAt, sunOn } from '@/lib/two-zodiacs'
import { decorate } from '@/lib/blog/lesson-decor'

test('a sidereal sign is the same or one back, and only the end of a sign keeps it', () => {
  for (let d = 0; d <= DAYS; d++) {
    const b = bothSigns(d)
    expect([0, 1]).toContain((b.tropical - b.sidereal + 12) % 12)
    expect(b.same).toBe(((sunOn(d) % 30) + 30) % 30 >= GAP)
  }
  expect(KEEPS.length).toBeGreaterThanOrEqual(12)
})
test('dragging finds the day the Sun is at a longitude', () => {
  for (let d = 0; d <= DAYS; d++) expect(Math.abs(dayAt(sunOn(d) + 0.001) - d)).toBeLessThanOrEqual(1)
})
test('Frida Kahlo: July 6, Sun moves back, Moon and rising sign stay, five of eleven in all', () => {
  expect(dateOf(FRIDA_DAY)).toBe('July 6')
  const by = Object.fromEntries(FRIDA_BOTH.map(p => [p.id, [p.tropical, p.sidereal]]))
  expect([by.SUN, by.MOON, by.RISING]).toEqual([['Cancer', 'Gemini'], ['Taurus', 'Taurus'], ['Leo', 'Leo']])
  expect(FRIDA_BOTH.filter(p => p.tropical === p.sidereal)).toHaveLength(5)
})
test('the article gets its headings only while it has none', () => {
  const slug = 'tropical-vs-sidereal-astrology', p = '<p>Which zodiac to use is a choice of tradition.</p>'
  expect(decorate(slug, p)).toContain('<h2>Choosing between them</h2>')
  expect(decorate(slug, '<h2>Mine</h2>' + p)).not.toContain('Choosing between them')
})
