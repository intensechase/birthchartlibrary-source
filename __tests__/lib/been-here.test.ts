import { returnState } from '@/lib/been-here'

const day = 86400000
const t0 = new Date('2026-12-01T12:00:00').getTime()

describe('returnState', () => {
  it('counts a later day within 30 days, once', () => {
    expect(returnState(`${t0}`, t0 + 2 * day)).toBe('returned')
    expect(returnState(`${t0}:counted`, t0 + 3 * day)).toBe('none')
  })
  it('ignores the same day, more than 30 days, and no chart yet', () => {
    expect(returnState(`${t0}`, t0 + 3600000)).toBe('none')
    expect(returnState(`${t0}`, t0 + 31 * day)).toBe('none')
    expect(returnState(null, t0)).toBe('none')
    expect(returnState('junk', t0)).toBe('none')
  })
})
