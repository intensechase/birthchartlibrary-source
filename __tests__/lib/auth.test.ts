import { hashPassword, verifyPassword, createToken, verifyToken, tokenStillValid, getUser, signOutOtherSessions } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'

jest.mock('@/lib/db', () => ({
  query: jest.fn(),
  queryOne: jest.fn(),
}))

describe('password hashing', () => {
  it('hashes and verifies a password', async () => {
    const hash = await hashPassword('correcthorsebatterystaple')
    expect(hash).not.toBe('correcthorsebatterystaple')
    await expect(verifyPassword('correcthorsebatterystaple', hash)).resolves.toBe(true)
  })

  it('rejects wrong password', async () => {
    const hash = await hashPassword('rightpassword')
    await expect(verifyPassword('wrongpassword', hash)).resolves.toBe(false)
  })
})

describe('JWT tokens', () => {
  const user = { id: 'user-123', email: 'test@example.com' }

  it('creates and verifies a token', () => {
    const token = createToken(user)
    const payload = verifyToken(token)
    expect(payload).not.toBeNull()
    expect(payload!.sub).toBe('user-123')
    expect(payload!.email).toBe('test@example.com')
  })

  it('returns null for tampered token', () => {
    const token = createToken(user)
    const tampered = token.slice(0, -5) + 'XXXXX'
    expect(verifyToken(tampered)).toBeNull()
  })

  it('returns null for completely invalid token', () => {
    expect(verifyToken('not.a.token')).toBeNull()
  })
})

describe('sign out everywhere (migration 0024)', () => {
  const user = { id: 'user-123', email: 'test@example.com' }
  const at = (sec: number) => new Date(sec * 1000)

  it('keeps every token while there is no cut-off', () => {
    expect(tokenStillValid(1_700_000_000, null)).toBe(true)
    expect(tokenStillValid(undefined, undefined)).toBe(true)
  })

  it('refuses a token issued before the cut-off, keeps one issued in or after its second', () => {
    expect(tokenStillValid(1_700_000_000 - 1, at(1_700_000_000))).toBe(false)
    expect(tokenStillValid(1_700_000_000, at(1_700_000_000))).toBe(true)
    expect(tokenStillValid(1_700_000_005, at(1_700_000_000).toISOString())).toBe(true)
    expect(tokenStillValid(undefined, at(1_700_000_000))).toBe(false)
  })

  function reqWith(token: string) {
    return { req: { cookies: { bcl_session: token } }, res: {} } as never
  }

  it('getUser returns null for a token older than the cut-off', async () => {
    const token = createToken(user)
    const iat = verifyToken(token)!.iat!
    ;(queryOne as jest.Mock).mockResolvedValueOnce({ ...user, is_admin: true, sessions_valid_after: at(iat + 1) })
    await expect(getUser(reqWith(token))).resolves.toBeNull()
  })

  it('getUser clears the cookie of a signed-out device', async () => {
    const token = createToken(user)
    const iat = verifyToken(token)!.iat!
    const headers: Record<string, unknown> = {}
    const res = { getHeader: (k: string) => headers[k], setHeader: (k: string, v: unknown) => { headers[k] = v } }
    ;(queryOne as jest.Mock).mockResolvedValueOnce({ ...user, is_admin: false, sessions_valid_after: at(iat + 1) })
    await expect(getUser({ req: { cookies: { bcl_session: token } }, res } as never)).resolves.toBeNull()
    expect((headers['Set-Cookie'] as string[]).some(c => c.startsWith('bcl_session=;'))).toBe(true)
  })

  it('getUser still returns the user for a token issued after the cut-off, without the cut-off column', async () => {
    const token = createToken(user)
    const iat = verifyToken(token)!.iat!
    ;(queryOne as jest.Mock).mockResolvedValueOnce({ ...user, is_admin: false, sessions_valid_after: at(iat) })
    await expect(getUser(reqWith(token))).resolves.toEqual({ ...user, is_admin: false })
  })

  it('signOutOtherSessions stores the cut-off, then gives this device a token that passes it', async () => {
    const headers: Record<string, unknown> = {}
    const res = { getHeader: (k: string) => headers[k], setHeader: (k: string, v: unknown) => { headers[k] = v } }
    ;(query as jest.Mock).mockResolvedValueOnce([])
    await signOutOtherSessions(res as never, user)
    const [sql, [cutoff, id]] = (query as jest.Mock).mock.calls.at(-1)
    expect(sql).toContain('sessions_valid_after = to_timestamp($1)')
    expect(id).toBe('user-123')
    const cookie = (headers['Set-Cookie'] as string[]).find(c => c.startsWith('bcl_session='))!
    const token = decodeURIComponent(cookie.split(';')[0].slice('bcl_session='.length))
    expect(tokenStillValid(verifyToken(token)!.iat, at(cutoff))).toBe(true)
  })
})
