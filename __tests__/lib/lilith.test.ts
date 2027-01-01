import { CHANGES, FIRST, HAWN, HAWN_LILITH, LAST, LINES, lilithMonth, monthIn } from '@/lib/lilith'
import { decorate } from '@/lib/blog/lesson-decor'

describe('lesson 31, Lilith', () => {
  it('moves one sign at a time, always forward', () => {
    CHANGES.slice(1).forEach(([, s], i) => expect(s).toBe((CHANGES[i][1] + 1) % 12))
  })
  it('answers every month, and points the path at the sign it names', () => {
    for (let m = FIRST * 12; m < (LAST + 1) * 12; m++) {
      const { lon, signs, note, stay } = lilithMonth(m)
      expect(signs).toContain(((Math.floor(lon / 30) % 12) + 12) % 12)
      expect(Boolean(note)).toBe(signs.length === 2)
      expect(Boolean(stay)).toBe(signs.length === 1)
    }
    expect(lilithMonth(1990 * 12 + 6)).toMatchObject({ signs: [7, 8], note: expect.stringContaining('Scorpio before July 30, and Sagittarius after it') })
  })
  it('a tapped sign gives a month wholly in that sign, and every sign has a line', () => {
    for (let s = 0; s < 12; s++) for (const m of [FIRST * 12, 1988 * 12, LAST * 12 + 11]) expect(lilithMonth(monthIn(s, m)).signs).toEqual([s])
    expect(LINES).toHaveLength(12)
  })
  it('draws every planet of Goldie Hawn\u2019s in its own sign and house', () => {
    const real: Record<string, [number, number]> = { SUN: [238.92, 11], MOON: [86.4, 6], MERCURY: [260.73, 12], VENUS: [221.64, 10], MARS: [122.09, 7], JUPITER: [198.47, 9], SATURN: [114.69, 7], URANUS: [76.1, 6], NEPTUNE: [187.94, 9], PLUTO: [131.79, 8] }
    const gap = (a: number, b: number) => (((b - a) % 360) + 360) % 360
    const house = (l: number) => HAWN.cusps.findIndex((c, h) => h > 0 && gap(c, l) < gap(c, HAWN.cusps[(h % 12) + 1]))
    for (const [id, [lon, h]] of Object.entries(real)) { expect(Math.floor(HAWN.place[id][0] / 30)).toBe(Math.floor(lon / 30)); expect([id, house(HAWN.place[id][0])]).toEqual([id, h]) }
    expect([house(HAWN_LILITH), Math.floor(HAWN_LILITH / 30)]).toEqual([10, 7])
  })
  it('places both pictures', () => {
    const out = decorate('lilith-in-your-birth-chart', '<p>It moves. The true (or osculating) Lilith follows.</p>\n<p>Lilith works best as a later layer.</p>')
    expect(out).toMatch(/True Lilith[\s\S]*<p>The true \(or osculating/)
    expect(out).toMatch(/Goldie Hawn[\s\S]*<p>Lilith works best/)
  })
  it('puts discs on the examples and changes no words', () => {
    const html = ['Lilith in Aries is read', 'Lilith in <a href="/x">Cancer</a> points'].map(t => `<p>${t}</p>`).join('\n'), out = decorate('lilith-in-your-birth-chart', html)
    expect(out.match(/hcoin/g)).toHaveLength(2)
    expect(out.replace(/<span class="hcoin.*?<\/span>/g, '').replace(/ class="layer"/g, '')).toBe(html)
  })
})
