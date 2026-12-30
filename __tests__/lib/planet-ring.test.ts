import { BY_SPEED, RING, VISITED, nearest, spot, track, yearOfSigns } from '@/lib/planet-ring'

test('ten planets, each on its own track, fastest inside', () => {
  expect(RING.map(p => p.id).sort()).toEqual([...BY_SPEED].sort())
  expect(new Set(BY_SPEED.map(track)).size).toBe(10)
  expect(track('MOON')).toBeLessThan(track('PLUTO'))
})
test('a tap on a planet finds that planet, and no two are drawn on top of each other', () => {
  for (const p of RING) {
    const [x, y] = spot(p.lon, track(p.id))
    expect(nearest(x, y)).toBe(p.id)
    for (const q of RING) if (q !== p) { const [a, b] = spot(q.lon, track(q.id)); expect(Math.hypot(a - x, b - y)).toBeGreaterThan(17) }
  }
})
test('the still has a row for every planet and lights as many boxes as it says', () => {
  const s = yearOfSigns()
  for (const p of RING) expect(s).toContain(`>${p.name}<`)
  expect((s.match(/<rect x/g) || []).length).toBe(120)
  expect((s.match(/height="20" rx="4" fill="#252C58"/g) || []).length).toBe(120 - Object.values(VISITED).reduce((a, b) => a + b, 0))
})
