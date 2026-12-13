import { spread, wheelAngle, extraPoints, degMin, orbLimit } from '@/lib/redesign/wheel-layout'
import { natalOrb } from '@/lib/interpretations/aspects'

const gapOf = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }
const minGap = (xs: number[]) => {
  let m = Infinity
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) m = Math.min(m, gapOf(xs[i], xs[j]))
  return m
}

describe('wheelAngle', () => {
  it('puts Rising at 9 o\'clock and runs counterclockwise', () => {
    expect(wheelAngle(100, 100)).toBe(180)
    expect(wheelAngle(190, 100)).toBe(270) // 90 degrees on from Rising = bottom (IC side)
    expect(wheelAngle(10, 100)).toBe(90)
  })
})

describe('spread', () => {
  it('leaves marks alone when they are already apart', () => {
    expect(spread([10, 50, 200], 7)).toEqual([10, 50, 200])
  })
  it('spreads a stellium evenly around where it really is', () => {
    const out = spread([100, 101, 102, 103], 7)
    expect(minGap(out)).toBeGreaterThanOrEqual(7 - 1e-9)
    expect(out.reduce((s, a) => s + a, 0) / 4).toBeCloseTo(101.5, 6) // centred on the true middle
    expect([...out].sort((a, b) => a - b)).toEqual(out) // keeps zodiac order
  })
  it('merges groups that touch after spreading', () => {
    const out = spread([100, 101, 110, 111, 112], 7)
    expect(minGap(out)).toBeGreaterThanOrEqual(7 - 1e-9)
  })
  it('handles a group across 0 degrees', () => {
    const out = spread([358, 359, 1, 2], 7)
    expect(minGap(out)).toBeGreaterThanOrEqual(7 - 1e-9)
    out.forEach(a => { expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThan(360) })
    expect(gapOf(out[0], 345)).toBeLessThan(gapOf(out[0], 30)) // stays near where it was
  })
  it('keeps every mark apart for a crowded 15-mark chart', () => {
    const xs = [10, 12, 13, 15, 16, 18, 40, 41, 43, 200, 201, 202, 203, 204, 205]
    expect(minGap(spread(xs, 7))).toBeGreaterThanOrEqual(7 - 1e-9)
  })
  it('returns results in the input order', () => {
    const out = spread([200, 100, 101], 7)
    expect(out[0]).toBe(200)
    expect(out[1]).toBeLessThan(out[2])
  })
})

describe('extraPoints', () => {
  it('puts the South Node opposite the North Node and Fortune by Asc + Moon - Sun', () => {
    const pts = extraPoints([{ id: 'NORTH_NODE', lon: 350 }, { id: 'SUN', lon: 100 }, { id: 'MOON', lon: 40 }], 20, 123.4)
    expect(pts.map(p => p.id)).toEqual(['SOUTH_NODE', 'FORTUNE', 'LILITH'])
    ;[170, 320, 123.4].forEach((lon, i) => expect(pts[i].lon).toBeCloseTo(lon, 9))
  })
})

describe('degMin', () => {
  it('never rounds up into the next sign', () => {
    expect(degMin(29.9999)).toEqual({ deg: 29, min: 59 })
    expect(degMin(42.5)).toEqual({ deg: 12, min: 30 })
  })
})

describe('orbLimit', () => {
  it('matches the site\'s natal orbs', () => {
    for (const t of ['conjunction', 'sextile', 'square', 'trine', 'opposition']) {
      for (const [a, b] of [['SUN', 'MARS'], ['VENUS', 'MOON'], ['MARS', 'SATURN']]) expect(orbLimit(t, a, b)).toBe(natalOrb(t, a, b))
    }
  })
})
