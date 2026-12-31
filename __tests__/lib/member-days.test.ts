import tallyRoute from '@/pages/api/tally'
import { memberOpens } from '@/lib/member-days'
import { query, queryOne } from '@/lib/db'
import { getUser, createToken, verifyToken } from '@/lib/auth'

jest.mock('@/lib/db', () => ({ query: jest.fn(async () => []), queryOne: jest.fn() }))
jest.mock('@/lib/auth', () => ({ ...jest.requireActual('@/lib/auth'), getUser: jest.fn() }))
jest.mock('@/lib/rate-limit', () => ({ rateLimit: jest.fn(async () => true) }))
const q = query as jest.Mock, one = queryOne as jest.Mock
const open = async (user: unknown, own: boolean) => {
  q.mockClear(); (getUser as jest.Mock).mockResolvedValue(user); one.mockResolvedValue({ own })
  const res: any = { headersSent: false, getHeader() {}, setHeader() {}, status() { return this }, end() { return this }, json() { return this } }
  await (tallyRoute as any)({ method: 'POST', body: { event: 'my_chart' }, cookies: {}, headers: { origin: 'https://birthchartlibrary.com' }, url: '/api/tally' }, res)
  return q.mock.calls
}
it('keeps one day for a member, and nothing else', async () => {
  const calls = await open({ id: 'm1', is_admin: false }, false)
  expect(calls).toHaveLength(1)
  expect(calls[0][0]).toMatch(/INSERT INTO member_days .* ON CONFLICT DO NOTHING/)
  expect(calls[0][1]).toEqual(['m1'])
})
it('leaves out the owner, marked accounts, and anyone signed out', async () => {
  expect(await open({ id: 'o', is_admin: true }, true)).toHaveLength(0)
  expect(await open({ id: 'k', is_admin: false }, true)).toHaveLength(0)
  expect(await open(null, false)).toHaveLength(0)
})
it('a failed count never stops the front desk', async () => {
  const err = jest.spyOn(console, 'error').mockImplementation(() => {}); one.mockRejectedValueOnce(new Error('down'))
  expect(await memberOpens()).toBeNull(); err.mockRestore()
})
it('a sign-in lasts 60 days', () => {
  const t = verifyToken(createToken({ id: 'a', email: 'a@example.com' })) as unknown as { iat: number; exp: number }
  expect(t.exp - t.iat).toBe(60 * 86400)
})
