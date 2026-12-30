import { BODIES, signOf } from '@/lib/birth-sky'
import { DAY, MOON_DAY, signAt, skyAt } from '@/lib/day-sky'
import { SIGN_NAMES } from '@/lib/redesign/astro'

const names = (from: number, to: number, n: 0 | 1 | 2) => {
  const out = new Set<string>()
  for (let v = from; v <= to; v += 0.05) out.add(SIGN_NAMES[signAt(skyAt(v)[n])])
  return [...out]
}

test('from 7 to 10 a.m. only Leo and Virgo were rising', () => {
  expect(names(14, 20, 2)).toEqual(['Leo', 'Virgo'])
})

test('the Moon changed from Taurus to Gemini that day', () => {
  expect(MOON_DAY.map(l => SIGN_NAMES[signAt(l)])).toEqual(['Taurus', 'Gemini'])
  expect(DAY[0][1]).toBe(MOON_DAY[0])
})

// Midnight and 11:59 p.m. from the site's engine (daySpans, 12/29); the engine itself can't run inside jest.
const SPANS: Record<string, [number, number]> = {
  SUN: [103.04, 103.99], MERCURY: [126.2, 126.56], VENUS: [83.91, 85.12], MARS: [283.5, 283.2], JUPITER: [110.36, 110.58],
  SATURN: [357.44, 357.45], URANUS: [280.63, 280.59], NEPTUNE: [102.38, 102.42], PLUTO: [83.74, 83.76],
}
test('the Sun and the eight planets kept their signs all day', () => {
  const rest = BODIES.filter(b => b.id !== 'MOON')
  expect(rest).toHaveLength(9)
  rest.forEach(b => SPANS[b.id].forEach(l => expect(signOf(l)).toBe(signOf(b.lon))))
  expect(Math.abs(MOON_DAY[1] - 67.43)).toBeLessThan(0.05)
})
