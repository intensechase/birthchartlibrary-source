import handler from '@/pages/api/admin/requests/[id]'
import { queryOne } from '@/lib/db'
import { getUser } from '@/lib/auth'

jest.mock('@/lib/db', () => ({ query: jest.fn(), queryOne: jest.fn() }))
jest.mock('@/lib/auth', () => ({ getUser: jest.fn() }))
jest.mock('@/lib/emails', () => ({ sendErrorAlert: jest.fn(async () => {}) }))
jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }))

const ID = '11111111-2222-4333-8444-555555555555', HOME = 'https://birthchartlibrary.com'
async function call(status: unknown, { user = { is_admin: true } as unknown, id = ID, origin = HOME, method = 'PATCH' } = {}) {
  ;(getUser as jest.Mock).mockResolvedValue(user)
  const res: any = { statusCode: 0, headersSent: false, status(c: number) { this.statusCode = c; return this }, json() { return this } }
  await (handler as any)({ method, query: { id }, body: { status }, headers: { origin }, url: '/api/admin/requests/x' }, res)
  return res.statusCode
}

describe('settling a reader request', () => {
  beforeEach(() => { (queryOne as jest.Mock).mockReset().mockResolvedValue({ id: ID }) })
  it('is for the owner only, from our own pages only', async () => {
    expect(await call('added', { user: null })).toBe(401)
    expect(await call('added', { user: { is_admin: false } })).toBe(401)
    expect(await call('added', { origin: 'https://example.com' })).toBe(403)
    expect(queryOne).not.toHaveBeenCalled()
  })
  it('takes three choices and nothing else, and never deletes', async () => {
    for (const s of ['added', 'declined', 'pending']) expect(await call(s)).toBe(200)
    expect((queryOne as jest.Mock).mock.calls.map(c => c[1])).toEqual([['added', ID], ['declined', ID], ['pending', ID]])
    expect(await call('gone')).toBe(400)
    expect(await call('added', { id: 'x' })).toBe(400)
    expect(await call('added', { method: 'DELETE' })).toBe(405)
    ;(queryOne as jest.Mock).mockResolvedValue(null)
    expect(await call('added')).toBe(404)
  })
})
