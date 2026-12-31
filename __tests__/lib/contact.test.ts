import type { NextApiRequest, NextApiResponse } from 'next'
jest.mock('@/lib/emails', () => ({ sendContactMessage: jest.fn(), sendErrorAlert: jest.fn(async () => {}) }))
jest.mock('@/lib/rate-limit', () => ({ rateLimit: jest.fn() }))
import handler from '@/pages/api/contact'
import { sendContactMessage } from '@/lib/emails'
import { rateLimit } from '@/lib/rate-limit'
import { env } from '@/lib/env'

const send = sendContactMessage as jest.Mock, limit = rateLimit as jest.Mock
const good = { name: 'Jane', email: 'Jane@Example.com', topic: 'Bug report', message: 'Hello', website: '' }
async function post(body: unknown, headers: Record<string, string> = { origin: new URL(env.appUrl).origin }) {
  const out = { code: 0, body: null as unknown }
  const res = { headersSent: false, status(c: number) { out.code = c; return res }, json(b: unknown) { out.body = b; return res } }
  await handler({ method: 'POST', url: '/api/contact', headers, body } as unknown as NextApiRequest, res as unknown as NextApiResponse)
  return out
}

describe('contact form', () => {
  beforeEach(() => { send.mockReset().mockResolvedValue(true); limit.mockReset().mockResolvedValue(true) })
  it('sends the message, with the address in lowercase', async () => {
    expect((await post(good)).code).toBe(200)
    expect(send).toHaveBeenCalledWith({ name: 'Jane', email: 'jane@example.com', topic: 'Bug report', message: 'Hello' })
  })
  it('never says sent when the mail service refused it', async () => {
    send.mockResolvedValue(false)
    expect((await post(good)).code).toBe(502)
  })
  it('puts only a listed topic in the subject', async () => {
    await post({ ...good, topic: 'Buy now' })
    expect(send.mock.calls[0][0].topic).toBe('General question')
  })
  it.each([[{ name: ' ' }], [{ email: 'a@b.com,c@d.com' }], [{ message: '' }], [{ message: 'x'.repeat(5001) }], [{ name: { a: 1 } }]])('turns away %j', async bad => {
    expect((await post({ ...good, ...bad })).code).toBe(400)
    expect(send).not.toHaveBeenCalled()
  })
  it('sends nothing when the hidden box is filled, past the limit, or from another site', async () => {
    expect((await post({ ...good, website: 'http://x.com' })).code).toBe(200)
    expect((await post(good, { origin: 'https://elsewhere.com' })).code).toBe(403)
    limit.mockResolvedValue(false)
    expect((await post(good)).code).toBe(429)
    expect(send).not.toHaveBeenCalled()
  })
})
