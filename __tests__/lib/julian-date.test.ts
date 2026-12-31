import { julianToGregorian } from '@/lib/julian-date'

describe('julianToGregorian', () => {
  it('matches known pairs', () => {
    expect(julianToGregorian('1582-10-05')).toBe('1582-10-15') // the day the calendar changed
    expect(julianToGregorian('1732-02-11')).toBe('1732-02-22') // George Washington
    expect(julianToGregorian('1890-01-29')).toBe('1890-02-10') // Boris Pasternak
    expect(julianToGregorian('1917-10-25')).toBe('1917-11-07') // the October Revolution
    expect(julianToGregorian('1700-02-29')).toBe('1700-03-11') // a leap day only the old calendar had
  })
  it('gives nothing for anything that is not a date', () => expect(julianToGregorian('1529')).toBeNull())
})
