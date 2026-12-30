import { OUTER, PLUTO_PAIR, STAYS, changing, sharedSigns } from '@/lib/outer-signs'
import { decorate } from '@/lib/blog/lesson-decor'

const slug = 'outer-planets-uranus-neptune-pluto', day = (d: string) => Date.parse(d)

test('stays run in order and each one is next door to the last', () => {
  for (const p of OUTER) STAYS[p].forEach((s, i, a) => {
    expect(s.from).toBeLessThan(s.to)
    if (i) expect([1, 11]).toContain((s.sign - a[i - 1].sign + 12) % 12)
  })
})

test('known signs: 1990, the 1984 back-step, and 2027', () => {
  expect(sharedSigns(day('1990-06-15')).now.map(s => s.sign)).toEqual([9, 9, 7])
  expect(sharedSigns(day('1984-06-15')).now.map(s => s.sign)).toEqual([8, 9, 6])
  expect(sharedSigns(day('2027-06-15')).now.map(s => s.sign)).toEqual([2, 0, 10])
  expect(changing(1984, 5)).toEqual(['NEPTUNE']); expect(changing(1990, 5)).toEqual([])
})

test('the two people share a Pluto sign, and only one has it by the Sun', () => {
  const gaps = PLUTO_PAIR.map(p => Math.abs(((p.sun - p.pluto + 540) % 360) - 180))
  expect(PLUTO_PAIR.map(p => Math.floor(p.pluto / 30))).toEqual([6, 6])
  expect(gaps[0]).toBeGreaterThan(100); expect(gaps[1]).toBeLessThan(2)
})

test('the lesson keeps every word, and headings are added only while it has none', () => {
  const html = '<p>Uranus takes about 84 years.</p><p>So it goes. What makes them personal is their house.</p><p>Modern astrologers gave each a sign.</p>'
  const out = decorate(slug, html), words = (h: string) => h.replace(/<h2>.*?<\/h2>|<div class="dstiles.*?<\/div><\/div>/g, '').replace(/<[^>]+>|\s/g, '')
  expect(words(out)).toBe(words(html))
  expect(out).toContain('<h2>How slowly they move</h2>')
  expect(decorate(slug, `<h2>How slowly they move</h2>${html}`).match(/<h2/g)).toHaveLength(1)
})
