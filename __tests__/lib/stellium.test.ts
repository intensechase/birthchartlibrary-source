import { FIVE, PLANETS, WOMEN, sharedAndOwn, stacks } from '@/lib/stellium'
import { decorate } from '@/lib/blog/lesson-decor'

describe('lesson 27, stelliums', () => {
  it('stacks the same five planets in Libra and in the 6th house', () => {
    for (const [by, col] of [['sign', 6], ['house', 5]] as const) {
      const s = stacks(by), five = PLANETS.map(p => p[0]).filter(id => s[id][0] === col)
      expect(five).toEqual(FIVE)
      expect(five.map(id => s[id][1])).toEqual([0, 1, 2, 3, 4])
      expect(new Set(Object.values(s).map(String)).size).toBe(10)
    }
  })
  it('names each planet it calls her own', () => {
    for (const w of WOMEN) for (const p of w.own) expect(w.say.toUpperCase()).toContain(p)
    expect(sharedAndOwn().match(/hcoin/g)).toHaveLength(14)
  })
  it('puts a disc on all twelve signs, linked or not, and changes no words', () => {
    const N = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']
    const html = `<ul>\n${N.map((n, i) => `<li><strong>${i % 3 ? n : `<a href="/x">${n}</a>`}:</strong> words</li>`).join('\n')}\n</ul>`
    const out = decorate('stellium-meaning-astrology', html), words = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, '')
    expect(out.match(/hcoin/g)).toHaveLength(12)
    expect(words(out)).toBe(words(html))
  })
})
