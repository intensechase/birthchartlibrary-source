jest.mock('@/lib/db', () => ({ query: jest.fn() }))
import { dayLabel, weekRange } from '@/lib/redesign/home-view'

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
