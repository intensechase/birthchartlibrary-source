import { cleanName, countName, topNames } from '@/lib/daily-names'
import tallyRoute from '@/pages/api/tally'
import { sendWeeklyReport } from '@/lib/weekly-report'
import { query, queryOne } from '@/lib/db'
import { getUser } from '@/lib/auth'

jest.mock('@/lib/db', () => ({ query: jest.fn(async () => []), queryOne: jest.fn() }))
jest.mock('@/lib/auth', () => ({ getUser: jest.fn() }))
jest.mock('@/lib/rate-limit', () => ({ rateLimit: jest.fn(async () => true) }))
jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn(), captureMessage: jest.fn() }))
const q = query as jest.Mock, one = queryOne as jest.Mock
const saved = () => q.mock.calls.filter(c => /INSERT INTO daily_names/.test(c[0])).map(c => c[1])
beforeEach(() => { q.mockReset().mockResolvedValue([]); one.mockReset() })

describe('what a daily total may be called', () => {
  it('keeps names, in any language', () => {
    expect(cleanName('miss', '  Zoë   KRAVITZ ')).toBe('zoë kravitz')
    expect(cleanName('miss', '乔丹')).toBe('乔丹')
    expect(cleanName('miss', '21 Savage')).toBe('21 savage')
  })
  it('never keeps an address, a link, a number, or a date', () => {
    for (const bad of ['me@example.com', 'www.x.org', 'example.com', '208 555 0100', 'jo 1987', '1/2/87', '<b>hi</b>', 'x'.repeat(51), 'ab', '12', 7, null, {}]) expect(cleanName('miss', bad)).toBeNull()
  })
  it('takes a slug for a chart, and only the site for a visit', () => {
    expect(cleanName('chart', 'betty-white')).toBe('betty-white')
    expect(cleanName('chart', '../admin')).toBeNull()
    expect(cleanName('from', 'www.Google.com')).toBe('google.com')
    expect(cleanName('from', 'https://google.com/search?q=me')).toBeNull()
    expect(cleanName('from', '10.0.0.1')).toBeNull()
    expect(cleanName('from', 'www.birthchartlibrary.com')).toBeNull()
  })
  it('a failure never reaches the reader or the page', async () => {
    const err = jest.spyOn(console, 'error').mockImplementation(() => {})
    q.mockRejectedValue(new Error('down'))
    await expect(countName('miss', 'someone')).resolves.toBeUndefined()
    await expect(topNames(30)).resolves.toBeNull()
    err.mockRestore()
  })
})

describe('/api/tally with a name', () => {
  const call = async (body: unknown, as: unknown = null, cookies = {}) => {
    ;(getUser as jest.Mock).mockResolvedValue(as)
    const res: any = { statusCode: 0, head: {}, getHeader() { return undefined }, setHeader(k: string, v: unknown) { this.head[k] = v }, headersSent: false, status(c: number) { this.statusCode = c; return this }, end() { return this }, json() { return this } }
    await (tallyRoute as any)({ method: 'POST', cookies, body, headers: { origin: 'https://birthchartlibrary.com' }, url: '/api/tally' }, res)
    marked = String(res.head['Set-Cookie'] ?? '')
    return res.statusCode
  }
  let marked = ''
  it('counts the chart beside the view, and a miss on its own', async () => {
    expect(await call({ event: 'library_view', name: 'betty-white' })).toBe(204)
    expect(saved()).toEqual([['chart', 'betty-white']])
    q.mockClear()
    expect(await call({ event: 'miss', name: 'Nobody Here' })).toBe(204)
    expect(q.mock.calls.map(c => c[1])).toEqual([['miss', 'nobody here']])
  })
  it('never counts the owner or a marked account, and marks the browser', async () => {
    one.mockResolvedValueOnce({ own: true })
    await call({ event: 'miss', name: 'nobody here' }, { id: 'a', is_admin: true })
    expect(marked).toMatch(/bcl_uncounted=1; Max-Age=34560000/)
    one.mockResolvedValueOnce({ own: true })
    await call({ event: 'chart_view', name: 'betty-white' }, { id: 'b', is_admin: false })
    expect(marked).toContain('bcl_uncounted=1')
    await call({ event: 'chart_view', name: 'betty-white' }, null, { bcl_uncounted: '1' }) // signed out, same browser
    expect(marked).toContain('Max-Age=34560000') // renewed
    expect(q).not.toHaveBeenCalled()
  })
  it('still counts every other member', async () => {
    one.mockResolvedValueOnce({ own: false })
    await call({ event: 'chart_view', name: 'betty-white' }, { id: 'c', is_admin: false })
    expect(marked).toBe('')
    expect(saved()).toEqual([['chart', 'betty-white']])
  })
})

describe('the Monday email', () => {
  const monday = new Date('2027-01-04T15:00:00Z')
  it('goes on Mondays only, and once', async () => {
    expect(await sendWeeklyReport(new Date('2027-01-05T15:00:00Z'))).toBe('not today')
    expect(one).not.toHaveBeenCalled()
    one.mockResolvedValueOnce(null)
    expect(await sendWeeklyReport(monday)).toBe('not today')
  })
  it('goes to the owner, with readers’ words escaped', async () => {
    one.mockResolvedValueOnce({ job: 'owner-weekly' }).mockResolvedValueOnce({ n: 2 })
    q.mockImplementation(async (sql: string, p?: unknown[]) => /FROM daily_counts/.test(sql) ? [{ event: 'chart_view', week: 1234, before: 9 }] : p?.[0] === 'miss' ? [{ name: 'a & "b"', n: 3 }] : [])
    const send = jest.spyOn(global, 'fetch' as never).mockResolvedValue({ ok: true } as never)
    expect(await sendWeeklyReport(monday)).toBe('sent')
    const mail = JSON.parse((send as unknown as jest.Mock).mock.calls[0][1].body)
    expect(mail.to).toBe('admin@birthchartlibrary.com')
    expect(mail.subject).toContain('1,234')
    expect(mail.html).toContain('a &amp;')
    expect(mail.html).not.toContain('a & "b"')
    expect(mail.html).toContain('2 waiting')
    send.mockRestore()
  })
})
