import { hashPassword } from '@/lib/auth'
import * as db from '@/lib/db'
import * as emails from '@/lib/emails'
import * as auth from '@/lib/auth'
import changeEmail from '@/pages/api/auth/change-email'
import login from '@/pages/api/auth/login'

jest.mock('@/lib/db', () => ({ query: jest.fn().mockResolvedValue([]), queryOne: jest.fn() }))
jest.mock('@/lib/audit', () => ({ logAuthEvent: jest.fn() }))
jest.mock('@/lib/own-visits', () => ({ markIfOwn: jest.fn() }))
jest.mock('@/lib/emails', () => ({ sendEmailChangeVerification: jest.fn(), sendErrorAlert: jest.fn().mockResolvedValue(undefined) }))

const one = db.queryOne as jest.Mock
async function call(handler: unknown, body: object, ip = '9.9.9.9') {
  const out: { status: number; json: { error?: string } } = { status: 0, json: {} }
  const res = { setHeader() {}, getHeader() {}, headersSent: false, status(s: number) { out.status = s; return res }, json(j: object) { out.json = j; return res } }
  const origin = new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://birthchartlibrary.com').origin
  await (handler as (a: unknown, b: unknown) => Promise<void>)({ method: 'POST', headers: { origin, 'cf-connecting-ip': ip }, cookies: {}, body, url: '/x' }, res)
  return out
}
beforeEach(() => { delete process.env.REDIS_URL })

it('changing the email needs the password', async () => {
  const password_hash = await hashPassword('right-pass1')
  jest.spyOn(auth, 'getUser').mockResolvedValue({ id: 'u1', email: 'old@x.com', is_admin: false })
  one.mockImplementation(async (sql: string) => (/password_hash/.test(sql) ? { password_hash } : null))
  expect((await call(changeEmail, { email: 'new@x.com' })).status).toBe(400)
  expect((await call(changeEmail, { email: 'new@x.com', password: 'wrong-pass1' })).status).toBe(403)
  expect((await call(changeEmail, { email: 'a@x.com,b@x.com', password: 'right-pass1' })).status).toBe(400)
  expect(emails.sendEmailChangeVerification).not.toHaveBeenCalled()
  expect((await call(changeEmail, { email: 'new@x.com', password: 'right-pass1' })).status).toBe(200)
  expect(emails.sendEmailChangeVerification).toHaveBeenCalledTimes(1)
}, 20000)

it('a stranger guessing can not lock the owner of an account out', async () => {
  one.mockResolvedValue({ id: 'u2', email: 'me@x.com', password_hash: await hashPassword('right-pass1') })
  const codes: number[] = []
  for (let i = 0; i < 11; i++) codes.push((await call(login, { email: 'me@x.com', password: 'nope' }, '7.7.7.7')).status)
  expect(codes).toEqual([...Array(10).fill(401), 429])
  expect((await call(login, { email: 'me@x.com', password: 'right-pass1' }, '8.8.4.4')).status).toBe(200)
}, 30000)
