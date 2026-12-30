import { BORN, LAST, skyAt } from '@/lib/day-sky'
import { CUSPS, houseOf } from '@/lib/birth-sky'
import { HOUSE_BLOCKS, cuspsAt, sunHouse, widthOf } from '@/lib/house-sky'

// Lesson 14: the house lines through the day Frida Kahlo was born.
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)

test('at her birth time the lines are the ones in her chart, and the Sun is in the same house', () => {
  const c = cuspsAt(BORN)
  for (let h = 1; h <= 12; h++) expect(off(c[h], CUSPS[h])).toBeLessThan(0.3)
  expect(sunHouse(BORN)).toBe(houseOf(skyAt(BORN)[0]))
})

test('at every five minutes the twelve houses fill the circle', () => {
  for (let v = 0; v <= LAST; v += 1 / 6) {
    const c = cuspsAt(v)
    let sum = 0
    for (let h = 1; h <= 12; h++) { const w = widthOf(c, h); expect(w).toBeGreaterThan(15); expect(w).toBeLessThan(50); sum += w }
    expect(sum).toBeCloseTo(360, 5)
  }
})

test('the Sun goes backward through all twelve houses, and the blocks cover the day', () => {
  expect(HOUSE_BLOCKS.map(b => b.house)).toEqual([4, 3, 2, 1, 12, 11, 10, 9, 8, 7, 6, 5, 4])
  expect(HOUSE_BLOCKS[0].from).toBe(0)
  expect(HOUSE_BLOCKS[HOUSE_BLOCKS.length - 1].to).toBeCloseTo(LAST, 5)
  HOUSE_BLOCKS.slice(1).forEach((b, i) => expect(b.from).toBe(HOUSE_BLOCKS[i].to))
})
