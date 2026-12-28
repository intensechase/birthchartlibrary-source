import { angleAspects, onAngle, ANGLE_MAX } from '@/lib/redesign/angle-aspects'

const all = () => true
describe('aspects to the rising point and the Midheaven (12/28)', () => {
  it('finds close aspects on both sides, across 0 degrees, closest first', () => {
    const bodies = [{ id: 'SUN', lon: 118 }, { id: 'MOON', lon: 239.5 }, { id: 'MARS', lon: 179 }]
    expect(angleAspects(bodies, 359, all)).toEqual([
      { id: 'MARS', type: 'opposition', orb: 0 }, { id: 'MOON', type: 'trine', orb: 0.5 }, { id: 'SUN', type: 'trine', orb: 1 }])
  })
  it('leaves out wide ones, conjunctions, and aspects with no text', () => {
    expect(angleAspects([{ id: 'SUN', lon: 93.1 }, { id: 'MOON', lon: 1 }], 0, all)).toEqual([])
    expect(angleAspects([{ id: 'SUN', lon: 90 }], 0, () => false)).toEqual([])
  })
  it('shows only a few per card', () => {
    expect(angleAspects([60, 90, 120, 180, 240].map((lon, i) => ({ id: String(i), lon })), 0, all)).toHaveLength(ANGLE_MAX)
  })
  it('a planet on the point: within 5 degrees either side', () => {
    expect(onAngle([{ id: 'PLUTO', lon: 356 }, { id: 'SUN', lon: 2 }, { id: 'MOON', lon: 6 }], 0).map(x => x.id)).toEqual(['SUN', 'PLUTO'])
  })
})
