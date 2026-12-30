import { ageOn, crossings, saturnAt } from '@/lib/saturn-return'
import { JUPITER, LOOPS, NINE_VIRGO, OPPOSITION, SATURN, TEN_SCORPIO, pointAt } from '@/lib/life-cycle'
import { decorate } from '@/lib/blog/lesson-decor'

const DAY = 864e5
test('the two 18 Libra returns match the Saturn table', () => {
  for (const l of LOOPS) {
    const base = Math.floor(saturnAt(l.from) / 360) * 360 + 180
    l.pts.forEach((v, i) => expect(Math.abs(saturnAt(l.from + i * 20 * DAY) - base - v)).toBeLessThan(0.06))
    const hits = crossings(base + 18, l.from, l.from + 550 * DAY)
    expect(hits).toHaveLength(l.hits.length)
    hits.forEach((h, i) => expect(Math.abs((h - l.from) / DAY - l.hits[i])).toBeLessThan(0.1))
    expect(Math.round(saturnAt(Date.parse(`${l.born} 12:00 UTC`)) % 360)).toBe(198)
  }
})
test('every checkpoint is found at its own age, and nothing between', () => {
  SATURN.points.forEach((_, i) => expect(pointAt(SATURN, ((i + 1) * SATURN.lap) / 4)).toBe(i + 1))
  expect([0, 3, 11, 25, 40, 90].map(a => pointAt(SATURN, a))).toEqual([0, 0, 0, 0, 0, 0])
})
test('dials and house discs go on in order', () => {
  const li = (a: string[]) => `<ul>\n${a.map(x => `<li><strong>${x}</strong> x</li>`).join('\n')}\n</ul>`
  const out = decorate('saturn-return-explained', li(['About 7:', 'About 14 to 15:']) + li(['1st house:', '2nd house:']))
  expect(out.match(/hcoin/g)).toHaveLength(4)
})
test('the opposition ring opens on 44, and the 10 Taurus example matches the Saturn table', () => {
  expect(pointAt(OPPOSITION, OPPOSITION.open!)).toBe(3)
  OPPOSITION.points.forEach((p, i) => { expect(pointAt(OPPOSITION, (i + 1) * OPPOSITION.lap / 2)).toBe(i + 1); expect(p.kind).toBe(i % 2 ? 'return' : 'opposite') })
  const born = Date.UTC(1940, 5, 10, 12), at = saturnAt(born)
  expect(Math.round(at) % 360).toBe(OPPOSITION.home)
  const hits = crossings(Math.round(at) + 540, born + 40 * 365.25 * DAY, born + 48 * 365.25 * DAY)
  expect(hits.map(h => new Date(h).toISOString().slice(0, 10))).toEqual(TEN_SCORPIO.map(([d]) => new Date(`${d} 12:00 UTC`).toISOString().slice(0, 10)))
  expect(hits.map(h => `Age ${ageOn(born, h)}`)).toEqual(TEN_SCORPIO.map(([, a]) => a))
})
test('Jupiter: six returns, each found at its age', () => {
  expect(JUPITER.points.map((p, i) => [Number(p.short), pointAt(JUPITER, (i + 1) * JUPITER.lap)])).toEqual([[12, 1], [24, 2], [36, 3], [48, 4], [59, 5], [71, 6]])
  JUPITER.points.forEach((p, i) => expect(Math.abs((i + 1) * JUPITER.lap - Number(p.short))).toBeLessThan(0.7))
  expect(NINE_VIRGO.every(([d, a]) => Number(d.slice(-4)) - 1932 === Number(a.replace(/\D/g, '')))).toBe(true)
})
