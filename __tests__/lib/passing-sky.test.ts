import { DAY, past } from '@/lib/mercury-sky'
import { LANES, PASSES } from '@/lib/passing-sky'
import { decorate } from '@/lib/blog/lesson-decor'

test('both planets slide back between their turning days, and forward outside them', () => {
  for (const p of Object.values(PASSES)) {
    const step = (t: number) => past(p.lon(t + DAY / 4), p.lon(t - DAY / 4)), { from, to, start, end } = p.retro
    expect(step(p.lo)).toBeGreaterThan(0); expect(step((from + to) / 2)).toBeLessThan(0); expect(step(p.hi)).toBeGreaterThan(0)
    expect(Math.abs(past(p.lon(from), start))).toBeLessThan(0.05); expect(Math.abs(past(p.lon(to), end))).toBeLessThan(0.05)
  }
})

test('the planet, Earth, and the dot stay inside the picture', () => {
  for (const p of Object.values(PASSES)) for (let t = p.lo; t <= p.hi; t += DAY) {
    for (const [x, y] of [p.spot(t), p.earth(t)]) { expect(x).toBeGreaterThan(14); expect(x).toBeLessThan(346); expect(y).toBeGreaterThan(88); expect(y).toBeLessThan(256) }
    expect(Math.abs(past(p.lon(t), p.middle)) * 6.4).toBeLessThan(150)
  }
})

test('every stretch runs forward in time', () => {
  expect(Object.keys(LANES)).toHaveLength(8)
  for (const spans of Object.values(LANES)) for (const [a, b] of spans) expect(Date.parse(a)).toBeLessThan(Date.parse(b))
})

test('headings are added only while the article has none', () => {
  const p = '<p>Here is roughly how often each planet goes retrograde.</p>', slug = 'retrograde-planet-in-birth-chart'
  expect(decorate(slug, p)).toContain('<h2>How common it is</h2>')
  expect(decorate(slug, `<h2>How common it is</h2>${p}`).match(/<h2/g)).toHaveLength(1)
})

test('the last line links both guides', () => {
  const out = decorate('retrograde-planet-in-birth-chart', '<p>It is covered in the Mercury retrograde guide and the transits guide.</p>')
  expect(out.match(/href="[^"]*"/g)).toEqual(['href="/blog/mercury-retrograde-meaning"', 'href="/blog/how-to-read-transits"'])
})
