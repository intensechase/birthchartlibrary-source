import { aspectAllDay, degreeAllDay, roughSpans, signAllDay, spansOf } from '@/lib/day-span'

const span = (start: number, end: number) => ({ start, end, retroStart: false, retroEnd: false })

describe('midnight to midnight', () => {
  it('keeps a sign only if it held all day', () => {
    expect(signAllDay(span(9.2, 23.6))).toBe('Aries')
    expect(signAllDay(span(26, 40))).toBeNull()
    expect(signAllDay(span(352, 6))).toBeNull() // across 0 Aries
    expect(signAllDay(undefined)).toBeNull()
  })

  it('keeps a whole degree only if it held all day', () => {
    expect(degreeAllDay(span(188.1, 188.2))).toBe(8)
    expect(degreeAllDay(span(264.4, 265.4))).toBeNull()
  })

  it('keeps an aspect only if it was in orb at both ends', () => {
    const jupiter = span(188, 188.1), saturn = span(188.8, 188.8), moon = span(9.2, 23.6)
    expect(aspectAllDay(jupiter, saturn, 0, 8)).toBe(true)
    expect(aspectAllDay(moon, jupiter, 180, 10)).toBe(false) // 1 degree off at midnight, 15 by the next
    expect(aspectAllDay(span(355, 355), span(2, 2), 0, 8)).toBe(true)
  })

  it('allows for a missing place, and pairs bodies by name', () => {
    const r = roughSpans([{ planet: 'MOON', longitude: 5, retrograde: false }])
    expect(signAllDay(r.MOON)).toBeNull()
    const s = spansOf([{ planet: 'MARS', longitude: 10, retrograde: true }], [{ planet: 'MARS', longitude: 10.3, retrograde: true }])
    expect(s.MARS.retroStart && s.MARS.retroEnd).toBe(true)
  })
})
