import { crossings, returnNow, saturnAt, saturnHouses, saturnNow, saturnReturns, yearRow } from '@/lib/saturn-return'

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)

test('Tom Hanks: the same three dates as the lesson (/learn/practice-timing)', () => {
  const a = saturnReturns('1956-07-09')!
  expect(a.sign).toBe('Scorpio')
  expect(a.degree).toBe(26)
  expect(a.returns[0].passes.map(p => day(p.at))).toEqual(['1985-01-22', '1985-04-22', '1985-10-17'])
  expect(a.returns[0].passes.map(p => p.backward)).toEqual([false, true, false])
})
test('Saturn enters Aries on the published 2025 and 2026 dates and leaves in 2028', () => {
  const zero = Math.floor(saturnAt(Date.UTC(2027, 0, 1)) / 30) * 30
  expect(crossings(zero, Date.UTC(2025, 0, 1), Date.UTC(2027, 0, 1)).map(day)).toEqual(['2025-05-25', '2025-09-01', '2026-02-14'])
  const n = saturnNow(Date.UTC(2026, 11, 22))
  expect(n.sign).toBe('Aries')
  expect(day(n.here.to)).toBe('2028-04-13')
})
test('every birth date gets three returns of one or three passes, all inside the time Saturn is in the sign', () => {
  for (let t = Date.UTC(1900, 0, 3); t < Date.UTC(2027, 0, 1); t += 97 * 86400000) {
    const a = saturnReturns(day(t))!
    expect(a.returns).toHaveLength(3)
    a.returns.forEach((r, i) => {
      expect([1, 3]).toContain(r.passes.length)
      expect(r.signFrom).toBeLessThanOrEqual(r.passes[0].at)
      expect(r.signTo).toBeGreaterThanOrEqual(r.passes[r.passes.length - 1].at)
      expect([[28, 29], [58, 58], [87, 88]][i]).toContain(r.age)
    })
  }
})
test('which return matters now', () => {
  const a = saturnReturns('1956-07-09')!
  expect(returnNow(a, Date.UTC(1980, 0, 1))).toMatchObject({ state: 'before', r: { n: 1 } })
  expect(returnNow(a, Date.UTC(1984, 0, 1))).toMatchObject({ state: 'sign', r: { n: 1 } })
  expect(returnNow(a, Date.UTC(1985, 5, 1))).toMatchObject({ state: 'exact', r: { n: 1 } })
  expect(returnNow(a, Date.UTC(2015, 0, 1))).toMatchObject({ state: 'after', r: { n: 2 } })
  expect(returnNow(a, Date.UTC(2026, 11, 22))).toMatchObject({ state: 'before', r: { n: 3 } })
})
test('bad, impossible and out of range dates give no answer', () => {
  for (const d of ['', '1997-02-30', '1899-12-31', '2028-01-01', 'x']) expect(saturnReturns(d)).toBeNull()
})
test("Saturn's house in both systems, and none without a birth time", () => {
  expect(saturnHouses(250, 290, 11)).toEqual({ placidus: 11, whole: 12, lon: 250 })
  expect(saturnHouses(10, 340, 1)).toEqual({ placidus: 1, whole: 2, lon: 10 })
  expect(saturnHouses(250, null, 11)).toBeNull()
})
test('a known birth time gives one answer with no margin, close to the date-only one', () => {
  const rough = saturnReturns('1956-07-09')!, exact = saturnReturns('1956-07-09', (rough.position + 0.03) % 360)!
  expect(exact.marginDays).toBe(0)
  expect(exact.otherSign).toBeNull()
  exact.returns[0].passes.forEach((p, i) => expect(Math.abs(p.at - rough.returns[0].passes[i].at)).toBeLessThan(3 * 86400000))
})
test('a year row covers a birthday inside it', () => {
  const r = yearRow(1997), a = saturnReturns('1997-05-14')!
  expect(r.signs).toEqual(['Aries'])
  expect(a.returns[0].passes[0].at).toBeGreaterThanOrEqual(r.first[0])
  expect(a.returns[0].passes[0].at).toBeLessThanOrEqual(r.first[1])
})
