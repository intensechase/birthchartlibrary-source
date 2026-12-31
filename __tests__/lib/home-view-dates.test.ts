jest.mock('@/lib/db', () => ({ query: jest.fn() }))
import { dayLabel, etDate, weekRange } from '@/lib/redesign/home-view'

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d))

describe('home calendar-day labels', () => {
  it('reads a UTC-midnight day as that day, not the evening before in Eastern time', () => {
    expect(dayLabel(utc(2026, 12, 13))).toBe('December 13')
    expect(dayLabel(utc(2027, 1, 1))).toBe('January 1')
  })
  it('names the month once within a month and twice across a month end', () => {
    expect(weekRange(utc(2026, 12, 10), utc(2026, 12, 16))).toBe('December 10 to 16')
    expect(weekRange(utc(2026, 12, 29), utc(2027, 1, 4))).toBe('December 29 to January 4')
  })
})

// 12/30: /born-on/september-9 named the people of September 8, because the page passed midnight UTC.
describe('birthday pages', () => {
  it('ask for their own day, every day of the year', () => {
    const src = require('fs').readFileSync('pages/born-on/[date].tsx', 'utf8')
    const hour = Number(src.match(/buildHomeView\(new Date\(Date\.UTC\(2024, m, day, (\d+)\)\)\)/)?.[1])
    for (let i = 0; i < 366; i++) {
      const want = new Date(Date.UTC(2024, 0, 1 + i))
      const got = etDate(new Date(Date.UTC(2024, 0, 1 + i, hour)))
      expect([got.m, got.day]).toEqual([want.getUTCMonth(), want.getUTCDate()])
    }
  })
})
