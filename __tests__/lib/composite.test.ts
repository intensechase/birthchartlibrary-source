import { existsSync, readFileSync } from 'fs'
import { autoLinkContent } from '@/lib/blog/auto-link'
import { decorate } from '@/lib/blog/lesson-decor'
import { PAIRS, degOf, halfway, signOf } from '@/lib/composite'

test('lesson 46: the halfway point goes the short way around', () => {
  expect(halfway(10, 80)).toBe(45)
  expect(halfway(350, 10)).toBe(0)
  expect(halfway(10, 350)).toBe(0)
  // The Davison part says a composite Mercury can land across from the Sun: Suns at 0 and 179, each Mercury within 16 degrees of its Sun.
  expect([halfway(0, 179), halfway(350, 195)]).toEqual([89.5, 272.5])
})
test('lesson 46: what the captions say about each planet', () => {
  expect(PAIRS.map(p => `${degOf(halfway(p.his, p.hers))} ${signOf(halfway(p.his, p.hers))}`)).toEqual(['22 Aquarius', '28 Aquarius', '13 Aquarius', '19 Pisces'])
  const venus = PAIRS[2], mars = PAIRS[3]
  expect([signOf(venus.his), signOf(venus.hers)]).not.toContain('Aquarius')
  expect(signOf(mars.his)).toBe('Aries')
})
const file = ['drafts/blog/lessons/composite-chart-explained.html', 'drafts/blog/lessons/shipped/composite-chart-explained.html'].find(f => existsSync(f))
;(file ? test : test.skip)('lesson 46: every still finds its place in the text', () => {
  const out = decorate('composite-chart-explained', autoLinkContent(readFileSync(file!, 'utf8'), [], {}))
  expect(out.match(/class="hcoin/g)).toHaveLength(5 + 2 + 2)
  expect(out.match(/dstiles/g)).toHaveLength(2)
  expect(out.match(/<figure/g)).toHaveLength(1)
})
