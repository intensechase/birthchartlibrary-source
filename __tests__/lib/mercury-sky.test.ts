import { DAY, RETROS, facing, mercuryAt, past, shadows, yearFrom } from '@/lib/mercury-sky'
import { autoLinkContent } from '@/lib/blog/auto-link'
import { decorate } from '@/lib/blog/lesson-decor'

// The planet engine is a stub in these tests; `npx tsx scripts/check-mercury-sky.ts` compares with the real one.
test('Mercury turns on the listed days, at the listed degrees', () => {
  const step = (t: number) => past(mercuryAt(t + DAY / 4).lon, mercuryAt(t - DAY / 4).lon)
  for (const x of RETROS) {
    expect(step(x.from - DAY)).toBeGreaterThan(0); expect(step(x.from + DAY)).toBeLessThan(0)
    expect(step(x.to - DAY)).toBeLessThan(0); expect(step(x.to + DAY)).toBeGreaterThan(0)
    expect(Math.abs(past(mercuryAt(x.from).lon, x.start))).toBeLessThan(0.05)
    expect(Math.abs(past(mercuryAt(x.to).lon, x.end))).toBeLessThan(0.05)
  }
})

test('Mercury stays in the picture all year, and the picture never jumps', () => {
  let last = facing(Date.UTC(2026, 11, 1))
  for (let t = Date.UTC(2026, 11, 1); t < Date.UTC(2029, 11, 31); t += DAY / 2) {
    expect(Math.abs(past(mercuryAt(t).lon, facing(t)))).toBeLessThan(32)
    expect(Math.abs(past(facing(t), last))).toBeLessThan(2.5)
    last = facing(t)
  }
})

test('the bar is always twelve months with at least three retrogrades', () => {
  for (const d of ['2026-12-30', '2027-11-15', '2028-06-01', '2031-01-01']) {
    const [a, b] = yearFrom(Date.parse(d))
    expect(Math.round((b - a) / DAY)).toBeGreaterThanOrEqual(365)
    expect(RETROS.filter(x => x.to > a && x.from < b).length).toBeGreaterThanOrEqual(3)
  }
})

test('the shadows run about two months, and the article keeps its words', () => {
  const [a, b] = shadows(RETROS[1])
  expect((b - a) / DAY).toBeGreaterThan(50); expect((b - a) / DAY).toBeLessThan(70)
  const out = decorate('mercury-retrograde-meaning', '<table><tbody><tr><td>2027</td><td>February 9</td><td>March 3</td><td>Pisces, back into Aquarius</td></tr></tbody></table><p><strong>The preshadow</strong> starts</p>')
  expect(out.match(/hcoin/g)).toHaveLength(2)
  expect(out).toContain('Pisces, back into Aquarius</td>'); expect(out).toContain('mrfold')
})

test('a row keeps its discs when the site has linked one of its signs', () => {
  const cell = (s: string) => decorate('mercury-retrograde-meaning', autoLinkContent(`<table><tbody><tr><td>${s}</td></tr></tbody></table>`))
  expect(cell('Pisces, back into Aquarius')).toMatch(/<a href/)
  expect(cell('Pisces, back into Aquarius').match(/hcoin/g)).toHaveLength(2)
  expect(cell('Gemini').match(/hcoin/g)).toHaveLength(1)
})
