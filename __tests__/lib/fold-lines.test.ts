import { foldLines } from '@/lib/redesign/fold-lines'

const b = (id: string, sign: string, house: number | null, x = {}) => ({ id, sign, house, deg: 1, lon: 1, retro: false, dignity: null, ...x })
const el = (m: string, n: number, max = n, status = '') => ({ m, n, max, status })
const view = (x = {}) => ({
  bodies: [b('SUN', 'Cancer', 10), b('MERCURY', 'Cancer', 10), b('VENUS', 'Gemini', 10), b('MARS', 'Pisces', 6), b('MOON', 'Leo', 11), b('NORTH_NODE', 'Scorpio', 3)],
  cusps: Array(13).fill(0),
  aspects: [{ key: 'a', a: 'URANUS', b: 'NEPTUNE', type: 'square', orb: 0.01 }, { key: 'b', a: 'SUN', b: 'MARS', type: 'trine', orb: 0.2 }, { key: 'c', a: 'MOON', b: 'PLUTO', type: 'conjunction', orb: 3 }],
  groups: [{ name: 'Elements', members: [el('Fire', 3), el('Water', 5, 5, 'dominant'), el('Earth', 1), el('Air', 1)] }],
  tiles: [{ label: 'Moon phase', value: 'New Moon phase', card: 'moon-phase' }], ...x,
}) as never

describe('the line on each folded section', () => {
  it('says something true about this chart', () => expect(foldLines(view())).toEqual({
    planets: 'Venus in Gemini, Mars in Pisces, and more',
    houses: 'Sun, Mercury, and Venus in the 10th, career',
    aspects: '3, the closest is Sun trine Mars', // not Uranus and Neptune, which everyone born then shares
    details: 'Mostly water, born in the New Moon phase',
  }))
  it('never names a sign, closest aspect, or element the birth date alone cannot settle', () => {
    const l = foldLines(view({
      bodies: [b('VENUS', 'Gemini', null, { alt: { sign: 'Taurus', when: 'earlier' } }), b('MARS', 'Pisces', null), b('MERCURY', 'Cancer', null)], cusps: null,
      aspects: [{ key: 'b', a: 'SUN', b: 'MARS', type: 'trine', orb: 0.2, loose: true }],
      groups: [{ name: 'Elements', members: [el('Fire', 3, 4), el('Water', 4, 4, 'dominant')] }], tiles: [],
    }))
    expect(l.planets).toBe('Mars in Pisces, Mercury in Cancer, and more')
    expect(l.aspects).toBe('1 between the planets')
    expect(l.details).toBe('Elements, numerology, and more')
  })
  it('counts a crowded house, and breaks a tie toward the Sun', () => {
    expect(foldLines(view({ bodies: ['SUN', 'VENUS', 'MARS', 'SATURN'].map(i => b(i, 'Leo', 8)) })).houses).toBe('Four planets in the 8th, shared money')
    expect(foldLines(view({ bodies: [b('MARS', 'Leo', 2), b('SUN', 'Leo', 5)] })).houses).toBe('Sun in the 5th, creativity')
  })
})
