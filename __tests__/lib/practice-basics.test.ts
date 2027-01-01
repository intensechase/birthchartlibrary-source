import { ASKS, SKIES } from '@/lib/practice-basics'
import { ELEMENT_OF, MODE_OF, SIGN_NAMES } from '@/lib/redesign/astro'

const sign = (lon: number) => SIGN_NAMES[Math.floor(lon / 30)]

describe('practice: the basics', () => {
  it('has the right answer for each sign read off a chart', () => {
    const z = SKIES.zendaya
    expect([z.sun, z.moon!, z.asc!].map(sign)).toEqual(ASKS.slice(0, 3).map(q => q.picks[q.right]))
  })
  it('has the right element and mode', () => {
    const z = SKIES.zendaya, b = SKIES.beyonce
    const earth = [z.sun, z.moon!, z.asc!].filter(l => ELEMENT_OF[sign(l)] === ASKS[3].picks[ASKS[3].right])
    expect(earth).toHaveLength(2)
    const hers = [b.sun, b.moon!, b.asc!].map(sign)
    expect(hers.filter(s => MODE_OF[s] === 'Cardinal')).toEqual([ASKS[4].picks[ASKS[4].right]])
  })
  it('changes only the rising sign ten minutes later', () => {
    const a = SKIES.beyonce, b = SKIES.later
    expect([sign(a.sun), sign(a.moon!)]).toEqual([sign(b.sun), sign(b.moon!)])
    expect([sign(a.asc!), sign(b.asc!)]).toEqual(['Aries', 'Taurus'])
  })
  it('explains every wrong answer and lights the signs it names', () => {
    for (const q of ASKS) expect(Object.keys(q.miss).map(Number)).toEqual(q.picks.map((_, i) => i).filter(i => i !== q.right))
    ASKS.slice(0, 3).forEach(q => expect(SIGN_NAMES[q.shows[q.shows.length - 1]]).toBe(q.picks[q.right]))
  })
})
