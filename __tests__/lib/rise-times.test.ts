import { DAY } from '@/lib/day-sky'
import { NEW_YORK, inWords, riseMinutes } from '@/lib/rise-times'

test('the twelve signs add up to one turn of the Earth', () => {
  expect(riseMinutes(NEW_YORK).reduce((a, b) => a + b)).toBeCloseTo(1436, 0)
})

test('New York: from a little over an hour to a little over two and a half', () => {
  const t = riseMinutes(NEW_YORK)
  expect(inWords(Math.min(...t))).toBe('1 hour 10 minutes')
  expect(inWords(Math.max(...t))).toBe('2 hours 35 minutes')
})

test('agrees with the chart engine: Leo over Coyoacan, July 6, 1907', () => {
  const when = (deg: number) => { const i = DAY.findIndex((d, n) => d[2] <= deg && DAY[n + 1][2] > deg); return (i + (deg - DAY[i][2]) / (DAY[i + 1][2] - DAY[i][2])) * 30 }
  expect(Math.abs(when(150) - when(120) - riseMinutes(19.35)[4])).toBeLessThan(2)
})
