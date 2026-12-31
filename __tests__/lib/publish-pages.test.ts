import handler from '@/pages/api/cron/publish-pages'

jest.mock('@/lib/db', () => ({ query: jest.fn(), queryOne: jest.fn() }))
jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }))
jest.mock('@/lib/content/cloudflare', () => ({ purgeUrls: jest.fn(async () => ({ ok: true, purged: 1 })) }))

function call(query: Record<string, string>, auth?: string) {
  const res: any = { statusCode: 0, body: null, headersSent: false, revalidate: jest.fn(async () => {}) }
  res.status = (c: number) => { res.statusCode = c; return res }
  res.json = (b: unknown) => { res.body = b; return res }
  const req: any = { method: 'GET', query, headers: auth ? { authorization: auth } : {}, url: '/api/cron/publish-pages' }
  return (handler as any)(req, res).then(() => res)
}
const OK = `Bearer ${process.env.CRON_SECRET}`

describe('/api/cron/publish-pages guards', () => {
  it('refuses a missing or wrong secret', async () => {
    expect((await call({ paths: '/interpretations/sun-in-leo' })).statusCode).toBe(401)
    expect((await call({ paths: '/interpretations/sun-in-leo' }, 'Bearer nope')).statusCode).toBe(401)
  })
  it('only accepts /interpretations/<slug> paths', async () => {
    const r = await call({ paths: '/interpretations/sun-in-leo,/admin,/celebrity-birth-charts/x' }, OK)
    expect(r.statusCode).toBe(400)
    expect(r.body.bad).toEqual(['/admin', '/celebrity-birth-charts/x'])
  })
  it('accepts the Chinese zodiac animal and year pages, nothing else under it', async () => {
    const r = await call({ paths: '/chinese-zodiac/tiger,/chinese-zodiac/year/1986,/love/a-and-b,/chinese-zodiac/year/x/y' }, OK)
    expect(r.statusCode).toBe(400)
    expect(r.body.bad).toEqual(['/chinese-zodiac/year/x/y'])
  })
  it('accepts the three pages that show how many library charts are open', async () => {
    expect((await call({ paths: '/,/method,/celebrity-birth-charts' }, OK)).statusCode).toBe(200)
    expect((await call({ paths: '//,/method/x,/account' }, OK)).body.bad).toEqual(['//', '/method/x', '/account'])
  })
  it('rebuilds and purges valid paths', async () => {
    const r = await call({ paths: '/interpretations/sun-in-leo,/interpretations/sun-in-house-5' }, OK)
    expect(r.statusCode).toBe(200)
    expect(r.revalidate).toHaveBeenCalledTimes(2)
    expect(r.body).toEqual({ revalidated: 2, purged: true })
  })
})
