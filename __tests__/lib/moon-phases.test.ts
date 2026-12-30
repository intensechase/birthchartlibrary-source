import { EIGHT, FRIDA_AHEAD, litAt, litPath, phaseOf } from '@/lib/moon-phases'
import { PHASES } from '@/lib/redesign/texts'
import { decorate } from '@/lib/blog/lesson-decor'

test('the lesson and the chart pages name every angle the same way', () => {
  for (let e = 0; e < 360; e++) expect(PHASES.find(p => e < p[0])![1].toLowerCase()).toContain(EIGHT[phaseOf(e)].name.toLowerCase())
})
test('dark at new, half at the quarters, full at 180, lit on the right while growing', () => {
  expect([0, 90, 180, 270].map(litAt)).toEqual([0, 50, 100, 50])
  expect(litPath(45, 10)).toBe('M0 -10A10 10 0 0 1 0 10A7.1 10 0 0 0 0 -10Z')    // thin, right
  expect(litPath(135, 10)).toBe('M0 -10A10 10 0 0 1 0 10A7.1 10 0 0 1 0 -10Z')   // fat, right
  expect(litPath(225, 10)).toBe('M0 -10A10 10 0 0 0 0 10A7.1 10 0 0 0 0 -10Z')   // fat, left
  expect(litPath(315, 10)).toBe('M0 -10A10 10 0 0 0 0 10A7.1 10 0 0 1 0 -10Z')   // thin, left
})
test('Frida Kahlo is just past the line into Balsamic', () => {
  expect(FRIDA_AHEAD).toBeCloseTo(316.34, 1)
  expect(EIGHT[phaseOf(FRIDA_AHEAD)].name).toBe('Balsamic')
})
test('the typed lines become a list only while all eight are there', () => {
  const lines = EIGHT.map((p, i) => `${i * 45} to ${i * 45 + 45} degrees: ${p.name}`), out = decorate('moon-phases-meaning', `<p>${lines.join('\n')}</p>`)
  expect(out.match(/<li>/g)).toHaveLength(8)
  expect(decorate('moon-phases-meaning', `<ul>\n${lines.map(l => `<li>${l}</li>`).join('\n')}\n</ul>`)).toBe(out)   // the saved list looks the same
  expect(decorate('moon-phases-meaning', `<p>${lines.slice(1).join('\n')}</p>`)).not.toContain('<li>')
})
