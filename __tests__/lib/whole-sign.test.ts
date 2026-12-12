import { toWholeSign, isWholeSignCusps } from '@/lib/redesign/astro'

// Boise, 14 Aug 1985 12:10 pm MDT (18:10 UT), Placidus values from lib/swisseph/calculate.ts (12/9).
// Placidus puts the Leo planets in the 10th (MC 27°19' Cancer, 11th from 1° Virgo); Whole Sign counts
// from Libra rising, so Leo is the 11th. The case that prompted the switch.
const boise = {
  ascendant: 202.6,
  houseCusps: [0, 202.6, 230.0, 262.1, 297.3, 331.0, 359.5, 22.6, 50.0, 82.1, 117.3, 151.0, 179.5],
  planets: [
    { planet: 'SUN', longitude: 141.9, house: 10 },
    { planet: 'MOON', longitude: 120.7, house: 10 },
    { planet: 'VENUS', longitude: 104.3, house: 9 },
    { planet: 'SATURN', longitude: 231.8, house: 2 },
    { planet: 'PLUTO', longitude: 212.2, house: 1 },
    { planet: 'JUPITER', longitude: 310.7, house: 4 },
  ],
}

describe('Whole Sign houses', () => {
  it('counts houses by sign from the rising sign', () => {
    const ws = toWholeSign(boise)
    const h = Object.fromEntries(ws.planets.map(p => [p.planet, p.house]))
    expect(h).toEqual({ SUN: 11, MOON: 11, VENUS: 10, SATURN: 2, PLUTO: 2, JUPITER: 5 })
    expect(ws.houseCusps).toEqual([0, 180, 210, 240, 270, 300, 330, 0, 30, 60, 90, 120, 150])
  })
  it('leaves the original chart alone', () => {
    toWholeSign(boise)
    expect(boise.planets[0].house).toBe(10)
  })
  it('wraps past Pisces rising', () => {
    const ws = toWholeSign({ ascendant: 355, planets: [{ longitude: 5, house: 1 }, { longitude: 350, house: 12 }] })
    expect(ws.planets.map(p => p.house)).toEqual([2, 1])
  })
  it('tells Whole Sign cusps from Placidus', () => {
    expect(isWholeSignCusps(toWholeSign(boise).houseCusps)).toBe(true)
    expect(isWholeSignCusps(boise.houseCusps)).toBe(false)
    expect(isWholeSignCusps([30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360])).toBe(true)
  })
})
