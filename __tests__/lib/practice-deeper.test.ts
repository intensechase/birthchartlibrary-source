import { getDignity } from '@/lib/dignities'
import { ASKS, CUSPS, SPOTS, STANDING } from '@/lib/practice-deeper'
import { SIGN_NAMES } from '@/lib/redesign/astro'

const sign = (id: string) => SIGN_NAMES[Math.floor(SPOTS.find(s => s[0] === id)![1] / 30)]
const inSign = (s: number) => SPOTS.filter(p => Math.floor(p[1] / 30) === s).map(p => p[0]).sort()

describe('practice: going deeper', () => {
  it('explains every wrong answer and no right one', () => {
    for (const q of ASKS) expect(Object.keys(q.miss).map(Number)).toEqual(q.picks.map((_, i) => i).filter(i => i !== q.right))
  })
  it('lights the planets that are really in the sign or house', () => {
    expect([...ASKS[0].before.planets!].sort()).toEqual(inSign(4))
    expect([...ASKS[4].after.planets!].sort()).toEqual([...inSign(4), ...inSign(5)].sort())
    expect(SIGN_NAMES.map((_, s) => inSign(s).length).filter(n => n > 2)).toHaveLength(2)
    const four = ASKS[5].after
    expect([...four.planets!].sort()).toEqual(SPOTS.filter(p => p[2] === four.house).map(p => p[0]).sort())
  })
  it('gives each old planet the standing the table gives it', () => {
    const words = { rulership: 'At home', exaltation: 'Exalted', detriment: 'Detriment', fall: 'Fall' }
    for (const [id, s, standing] of STANDING) {
      expect(s).toBe(sign(id))
      const d = getDignity(id, s)
      expect(standing.split(',')[0]).toBe(d ? words[d] : 'Blank')
    }
  })
  it('keeps the discs from touching', () => {
    const at = SPOTS.map(([, lon, , d]) => { const r = [120, 88, 56][d], a = lon * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)] })
    at.forEach((a, i) => at.slice(i + 1).forEach(b => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(30)))
    expect(CUSPS).toHaveLength(12)
  })
})
