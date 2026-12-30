import { decorate } from '@/lib/blog/lesson-decor'
import { HER_SUN, HER_VENUS, LAST_RETURN, OLDEST, atAge, dayFor, houseWheel, mod, movedText, near, placeOn, returnTimes, starts, startsAt, sunSigns, threePasses, twoPlaces, wide } from '@/lib/timing-sky'
import { NEAR, NEW_YORK_24, PROGRESSED, RETURNS } from '@/lib/timing-tables'

test('each planet is on her Venus at its exact passes, and within 2 degrees through each colored part', () => {
  for (const p of ['SATURN', 'MARS', 'SUN']) {
    NEAR[p].hits.forEach(h => expect(Math.abs(near(placeOn(p, h), HER_VENUS))).toBeLessThan(0.05))
    NEAR[p].spans.forEach(([a, b]) => [a, (a + b) / 2, b].forEach(d => expect(Math.abs(near(placeOn(p, d), HER_VENUS))).toBeLessThan(2.05)))
  }
  expect(NEAR.SATURN.hits).toHaveLength(3)
})
test('the day count matches the article: age 30 is April 9, age 45 is April 24', () => {
  expect([dayFor(30), dayFor(45), dayFor(0)]).toEqual(['April 9', 'April 24', 'March 10'])
  Object.values(PROGRESSED).forEach(a => expect(a).toHaveLength(OLDEST + 1))
  expect(movedText('SUN', 30)).toContain('30 degrees'); expect(movedText('MOON', 30)).toContain('once and 34 degrees'); expect(movedText('MARS', 1)).toContain('1 degree from')
  expect(movedText('SUN', 30)).toContain('left Pisces at about 10.')
  expect(movedText('MERCURY', 50)).toContain('moving backward'); expect(movedText('MERCURY', 80)).not.toContain('backward')
  expect(atAge('SUN', 80)).toBeGreaterThan(atAge('SUN', 0))
})
test('the Sun is in the house each return says, and the twelve houses close the circle', () => {
  const holds = (cu: number[], h: number) => mod(HER_SUN - cu[h]) < wide(cu, h)
  expect(RETURNS).toHaveLength(LAST_RETURN + 1)
  RETURNS.forEach(([, , six, h]) => { const cu = starts(six); expect(holds(cu, h)).toBe(true); expect([...Array(12)].reduce((t, _, i) => t + wide(cu, i + 1), 0)).toBeCloseTo(360, 5) })
  expect(holds(starts(NEW_YORK_24[0]), NEW_YORK_24[1])).toBe(true)
  expect(startsAt(LAST_RETURN)).toEqual(starts(RETURNS[LAST_RETURN][2])); expect(RETURNS[0][3]).toBe(11)
})
test('still pictures draw clean numbers', () => {
  for (const html of [threePasses(), sunSigns(), returnTimes(), twoPlaces(), houseWheel(startsAt(3.4), 3)]) expect(html).not.toMatch(/NaN|undefined/)
  expect(sunSigns()).toContain('>28<'); expect(sunSigns()).toContain('>5<')
})
test('decorating changes no words and is the same whether headings are saved or not', () => {
  const p = '<p>The moment falls within about a day of it. Someone born late in the evening may find so.</p>'
  const saved = decorate('what-is-a-solar-return', '<h2>Not always on your birthday</h2>' + p)
  expect(decorate('what-is-a-solar-return', p)).toBe(saved)
})
