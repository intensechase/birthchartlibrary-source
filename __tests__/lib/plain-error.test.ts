import { plainError, RELOAD_MESSAGE, LATER_MESSAGE } from '@/lib/plain-error'
import { UNDER_AGE_MESSAGE } from '@/lib/age'

describe('plainError (design review #20)', () => {
  it('never shows the bare technical words', () => {
    expect(plainError(403, 'Forbidden')).toBe(RELOAD_MESSAGE)
    expect(plainError(403, 'Challenge verification failed')).toBe(RELOAD_MESSAGE)
    expect(plainError(500, 'Internal server error')).toBe(LATER_MESSAGE)
    expect(plainError(400, 'Invalid coordinates')).not.toMatch(/invalid/i)
    expect(plainError(400, 'Something went wrong.')).not.toBe('Something went wrong.')
  })
  it('passes through messages written for readers', () => {
    expect(plainError(400, UNDER_AGE_MESSAGE)).toBe(UNDER_AGE_MESSAGE)
    expect(plainError(401, 'Wrong email or password')).toBe('Wrong email or password')
  })
  it('handles a missing or non-JSON body', () => {
    expect(plainError(502, undefined)).toBe(LATER_MESSAGE)
    expect(plainError(429, null)).toMatch(/try again/)
  })
})
