import { BODIES } from '@/lib/birth-sky'
import { houseAt } from '@/lib/house-sky'
import { PLACE, SYSTEMS, between, cuspsOf, flatChart, houseBy, movedBy, wheelAt } from '@/lib/house-systems'

// Lesson 16: one chart in three house systems.
test('Equal moves one of her planets and Whole Sign moves seven', () => {
  expect(movedBy('P')).toEqual([])
  expect(movedBy('E')).toEqual(['PLUTO'])
  expect(movedBy('W').sort()).toEqual(['JUPITER', 'MARS', 'MERCURY', 'NEPTUNE', 'PLUTO', 'SUN', 'URANUS'])
})
test('every disc is drawn in the house and sign its planet is in, in all three systems', () => {
  for (const s of SYSTEMS) for (const b of BODIES) {
    expect([s.id, b.id, houseAt(s.cusps, PLACE[b.id][0])]).toEqual([s.id, b.id, houseBy(s.id, b.id)])
    expect(Math.floor(PLACE[b.id][0] / 30)).toBe(Math.floor(b.lon / 30))
  }
})
test('no two discs are drawn on top of each other', () => {
  const p = BODIES.map(b => wheelAt(...PLACE[b.id]))
  p.forEach((a, i) => p.slice(i + 1).forEach(b => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(25)))
})
test('sliding lines start and end in the right place and never go the long way', () => {
  const a = cuspsOf('P'), b = cuspsOf('W')
  const off = (x: number, y: number) => Math.abs((((x - y + 180) % 360) + 360) % 360 - 180)
  for (let h = 1; h <= 12; h++) {
    expect(off(between(a, b, 0)[h], a[h])).toBeLessThan(0.001)
    expect(off(between(a, b, 1)[h], b[h])).toBeLessThan(0.001)
    expect(off(between(a, b, 0.5)[h], a[h])).toBeLessThanOrEqual(off(a[h], b[h]) / 2 + 0.001)
  }
})
test('the text\u2019s tiles: the Midheaven is in the 9th in Equal houses and the 10th in Whole Sign', () => {
  expect(houseAt(cuspsOf('E'), cuspsOf('P')[10])).toBe(9)
  expect(houseAt(cuspsOf('W'), cuspsOf('P')[10])).toBe(10)
})
test('the flat picture says where Jupiter is in each', () => {
  expect(flatChart('JUPITER')).toContain('Jupiter: 11th house in Placidus, 11th house in Equal, 12th house in Whole Sign')
})
