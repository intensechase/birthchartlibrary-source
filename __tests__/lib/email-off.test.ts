import { emailOffLinks, checkEmailOff } from '@/lib/email-off'

const id = '3f2b8c1e-9a4d-4e2f-8b7a-1c2d3e4f5a6b'
const other = '11111111-2222-4333-8444-555555555555'

describe('email-off links', () => {
  const s = new URL(emailOffLinks(id).api).searchParams.get('s')!
  it('accepts the signature it made', () => expect(checkEmailOff(id, s)).toBe(true))
  it('rejects the signature for another account', () => expect(checkEmailOff(other, s)).toBe(false))
  it('rejects a changed signature', () => expect(checkEmailOff(id, s.slice(0, -1) + (s.endsWith('A') ? 'B' : 'A'))).toBe(false))
  it('rejects an empty signature', () => expect(checkEmailOff(id, '')).toBe(false))
  it('points the page link at /email-off', () => expect(emailOffLinks(id).page).toContain('/email-off?u='))
})
