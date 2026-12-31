/** @jest-environment node */
// Readers never wait for a broken Redis (Dec 27 to 30, 2026: every search took 4 to 8 seconds).
jest.mock('@sentry/nextjs', () => ({ captureMessage: jest.fn() }))
const asked = jest.fn()
jest.mock('ioredis', () => jest.fn().mockImplementation(() => ({ on: jest.fn(), incr: asked, expire: jest.fn() })))

it('gives up quickly, keeps counting in memory, and leaves Redis alone for a while', async () => {
  process.env.REDIS_URL = 'redis://10.0.0.3:6379'
  asked.mockImplementation(() => new Promise(() => {})) // never answers
  const { rateLimit } = await import('@/lib/rate-limit')
  const start = Date.now()
  const answers = []
  for (let i = 0; i < 4; i++) answers.push(await rateLimit('broken', 3, 60000))
  expect(answers).toEqual([true, true, true, false]) // the limit still holds
  expect(Date.now() - start).toBeLessThan(700)
  expect(asked).toHaveBeenCalledTimes(1)
})
