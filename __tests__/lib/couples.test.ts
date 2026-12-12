import fs from 'fs'
import path from 'path'
import { knownSunSign } from '@/lib/couples'

jest.mock('@/lib/db', () => ({ query: jest.fn() }))

describe('couples', () => {
  it('gives no sign for an untimed Sun on the edge of a sign', () => {
    expect(knownSunSign('Gemini', 29.72, false)).toBeNull()
    expect(knownSunSign('Leo', 0.11, false)).toBeNull()
    expect(knownSunSign('Leo', 0.11, true)).toBe('Leo')
    expect(knownSunSign('Libra', 12.1, false)).toBe('Libra')
    expect(knownSunSign(null, null, true)).toBeNull()
  })

  it('never types a sign in the list', () => {
    const csv = fs.readFileSync(path.join(process.cwd(), 'data', 'celebrity-couples.csv'), 'utf-8')
    expect(csv).not.toMatch(/,(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)(,|$)/m)
    for (const l of csv.trim().split(/\r?\n/).slice(1)) expect(['current', 'past']).toContain(l.split(',')[2])
  })
})
