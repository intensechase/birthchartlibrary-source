import { POINTS, blocks, exampleTally, total, withAndWithout } from '@/lib/dominant'
import { decorate } from '@/lib/blog/lesson-decor'

const score = (from = 0) => Object.fromEntries(POINTS.map(([id, p]) => [id, total(p, 4, from)]))
describe('lesson 22, the dominant planet', () => {
  it('gives Mercury 11 and the Sun 5, and a tie without a birth time', () => {
    const s = score(), d = score(2)
    expect([s.MERCURY, s.SUN]).toEqual([11, 5])
    expect(Object.values(s).filter(n => n >= 5)).toHaveLength(2)
    expect([d.MERCURY, d.SUN]).toEqual([5, 5])
    expect(Math.max(...Object.entries(d).filter(([id]) => id !== 'MERCURY' && id !== 'SUN').map(e => e[1]))).toBeLessThan(5)
  })
  it('draws one block for each point', () => {
    expect(blocks([3, 0, 2, 1, 0])).toEqual([0, 0, 0, 2, 2, 3])
    const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)
    expect(withAndWithout().match(/<rect/g)).toHaveLength(sum(score()) + sum(score(2)))
    expect(exampleTally().match(/<rect/g)).toHaveLength(17)
  })
  it('numbers the five rules and changes no words', () => {
    const html = ['Chart ruler: 3 points (birth time needed).', 'Within about 5 degrees of the Ascendant: 3 points.', 'In its own sign or its exaltation: 2 points.', 'Rules the sign your Sun or Moon is in: 1 point for each.', 'Each major aspect: 1 point.'].map(t => `<p>${t}</p>`).join('\n')
    const out = decorate('finding-your-dominant-planet', html)
    expect(out.match(/hcoin/g)).toHaveLength(5)
    expect(out.replace(/<span class="hcoin.*?<\/span>/g, '').replace(/ class="layer"/g, '')).toBe(html)
  })
})
