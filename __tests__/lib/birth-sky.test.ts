import { BODIES, HOUSE_WORDS, houseOf, signOf } from '@/lib/birth-sky'
import { SIGN_NAMES } from '@/lib/redesign/astro'

test('signs and houses match her chart page', () => {
  expect(BODIES.map(b => `${b.name} ${SIGN_NAMES[signOf(b.lon)]} ${houseOf(b.lon)}`)).toEqual([
    'Sun Cancer 11', 'Moon Taurus 10', 'Mercury Leo 12', 'Venus Gemini 11', 'Mars Capricorn 5',
    'Jupiter Cancer 11', 'Saturn Pisces 8', 'Uranus Capricorn 5', 'Neptune Cancer 11', 'Pluto Gemini 10',
  ])
  expect(HOUSE_WORDS).toHaveLength(13)
})

test('a planet nudged for room stays in its own sign and house', () => {
  BODIES.forEach(b => {
    expect(signOf(b.drawn)).toBe(signOf(b.lon))
    expect(houseOf(b.drawn)).toBe(houseOf(b.lon))
  })
})
