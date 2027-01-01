import { ASKS, BIRTHDAY, BORN, CROSSED, DATES, PATH, TO_LEO, pathAt, placeOf } from '@/lib/practice-timing'
import { SIGN_NAMES } from '@/lib/redesign/astro'

describe('practice: timing', () => {
  it('explains every wrong answer and no right one', () => {
    for (const q of ASKS) expect(Object.keys(q.miss).map(Number)).toEqual(q.picks.map((_, i) => i).filter(i => i !== q.right))
  })
  it('keeps answers short enough that the picture stays put', () => {
    for (const q of ASKS) for (const t of [q.why, ...Object.values(q.miss)]) expect(t.length).toBeLessThanOrEqual(85)
  })
  it('lights the sign the planet is really in', () => {
    for (const q of ASKS) for (const l of [q.before, q.after]) if (l.sign !== undefined) expect(SIGN_NAMES[Math.floor((placeOf(l.planet, l.gone) + 0.01) / 30)]).toBe(SIGN_NAMES[l.sign])
  })
  it('draws three crossings in 1985, and his birthday below the line', () => {
    const turns = PATH.slice(1).filter((l, i) => (l >= BORN.SATURN) !== (PATH[i] >= BORN.SATURN))
    expect(turns).toHaveLength(CROSSED.length)
    for (const d of CROSSED) expect(Math.abs(pathAt(d) - BORN.SATURN)).toBeLessThan(0.1)
    expect(BORN.SATURN - pathAt(BIRTHDAY)).toBeGreaterThan(4.5)
  })
  it('lists his dates in order of age', () => {
    const ages = DATES.map(d => parseInt(d[3]))
    expect(ages).toEqual([...ages].sort((a, b) => a - b))
    expect(Math.floor(TO_LEO / 0.954)).toBe(13)
  })
})
