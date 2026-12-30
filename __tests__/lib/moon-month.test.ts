import { BODIES } from '@/lib/birth-sky'
import { FRIDA_CHANGE, LAST, MOON_BLOCKS, dateAt, dayOf, moonAt, signOf, sunAt } from '@/lib/moon-month'

// Lesson 11: the Moon through the month after Frida Kahlo's birth.
test('it starts at the Sun and Moon in her chart', () => {
  const lon = (id: string) => BODIES.find(b => b.id === id)!.lon
  expect(Math.abs(moonAt(0) - lon('MOON'))).toBeLessThan(0.05)
  expect(Math.abs(sunAt(0) - lon('SUN'))).toBeLessThan(0.05)
})

test('the blocks run through all twelve signs in order, about two to three days each', () => {
  expect(MOON_BLOCKS.map(b => b.sign)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1])
  MOON_BLOCKS.forEach((b, i) => {
    expect(b.from).toBe(i ? MOON_BLOCKS[i - 1].to : 0)
    expect(signOf(moonAt((b.from + b.to) / 2))).toBe(b.sign)
    if (i && i < 12) { expect(b.to - b.from).toBeGreaterThan(1.8); expect(b.to - b.from).toBeLessThan(2.7) }
  })
  expect(MOON_BLOCKS[12].to).toBe(LAST)
})

test('a day and its longitude agree both ways, and the month ends where it began', () => {
  for (let d = 0; d <= LAST; d += 0.05) expect(dayOf(moonAt(d))).toBeCloseTo(d, 6)
  expect(Math.abs(moonAt(LAST) - moonAt(0) - 360)).toBeLessThan(0.5)
  expect([dateAt(0), dateAt(LAST)]).toEqual(['July 6', 'August 2'])
})

test('the Moon changed signs 34 minutes after she was born', () => {
  expect(FRIDA_CHANGE - 510).toBe(34)
  expect(Math.abs(dayOf(60) * 1440 - 34)).toBeLessThan(3)
})
