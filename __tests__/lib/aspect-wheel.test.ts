import { apart, aspectAt, possible } from '@/lib/aspect-wheel'

test('distance goes the short way round', () => {
  expect(apart(350, 10)).toBe(20)
  expect(apart(240, 0)).toBe(120)
})
test('same reach as the charts: 10 with the Sun or Moon, 8 without, 4 for a sextile', () => {
  expect(aspectAt(130, 'SUN', 'MARS')).toBe('trine')
  expect(aspectAt(129, 'VENUS', 'MARS')).toBeNull()
  expect(aspectAt(65, 'SUN', 'MOON')).toBeNull()
  expect(aspectAt(0, 'SUN', 'MOON')).toBe('conjunction')
})
test('Mercury and Venus never get far from the Sun', () => {
  expect(possible('conjunction', 'SUN', 'MERCURY')).toBe(true)
  expect(possible('sextile', 'SUN', 'VENUS')).toBe(false)
  expect(possible('trine', 'VENUS', 'SUN')).toBe(false)
  expect(possible('sextile', 'MERCURY', 'VENUS')).toBe(true)
  expect(possible('opposition', 'SUN', 'MOON')).toBe(true)
})
