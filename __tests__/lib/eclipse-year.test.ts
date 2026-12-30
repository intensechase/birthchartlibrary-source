import { SHADOW_R, SUN_R, TALL, YEAR, drawnLat, moonR } from '@/lib/eclipse-year'
import { ECLIPSES } from '@/lib/eclipses'
import { decorate } from '@/lib/blog/lesson-decor'

test('all of NASA\u2019s 2027 eclipses are on the slider, solar at New and lunar at Full', () => {
  const hits = YEAR.filter(m => m.kind)
  expect(hits.map(m => m.iso)).toEqual(ECLIPSES.filter(e => e.date.startsWith('2027')).map(e => e.date))
  for (const m of hits) expect(m.kind).toContain(m.full ? 'lunar' : 'solar')
})
test('the discs touch when there is an eclipse, and only then', () => {
  for (const m of YEAR) expect([m.iso, Math.abs(drawnLat(m)) * TALL < moonR(m) + (m.full ? SHADOW_R : SUN_R)]).toEqual([m.iso, m.kind !== ''])
})
test('typed headings become headings, and other text is left alone', () => {
  const out = decorate('eclipse-season-what-eclipses-mean', '<p>The two kinds</p><p>Timing</p><p>Something else</p>')
  expect(out).toContain('<h2>The two kinds</h2>')
  expect(out).toContain('<h2>Timing</h2>')
  expect(out).toContain('<p>Something else</p>')
})
