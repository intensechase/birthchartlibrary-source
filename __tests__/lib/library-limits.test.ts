import { CRAWLERS_PER_DAY, isCrawler, PER_VISITOR, siteMayOpen, visitorMayOpen } from '@/lib/library-limits'
import { sendLibraryAlert } from '@/lib/emails'

jest.mock('@/lib/emails', () => ({ sendLibraryAlert: jest.fn().mockResolvedValue(undefined) }))
const sent = sendLibraryAlert as jest.Mock
const T0 = new Date('2027-01-05T12:00:00Z').getTime()
beforeEach(() => { delete process.env.REDIS_URL; jest.useFakeTimers({ now: T0 }); sent.mockClear() })
afterEach(() => jest.useRealTimers())

const open = async (ip: string, n: number) => { let ok = 0; for (let i = 0; i < n; i++) if (await visitorMayOpen(ip)) ok++; return ok }

describe('library chart limits', () => {
  it('lets a visitor open 40 in ten minutes and 120 in a day, and nobody else pays for it', async () => {
    expect(await open('a', 45)).toBe(40)
    let total = 40
    for (let k = 1; k <= 6; k++) { jest.setSystemTime(T0 + k * 11 * 60 * 1000); total += await open('a', 45) }
    expect(total).toBe(PER_VISITOR.day)
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent).toHaveBeenCalledWith('visitor', 120)
    expect(await open('b', 5)).toBe(5)
    jest.setSystemTime(T0 + 25 * 60 * 60 * 1000)
    expect(await open('a', 5)).toBe(5)
  })
  it('never stops the owner, and sends no email about him', async () => {
    const owner = async () => true
    let ok = 0
    for (let k = 0; k < 5; k++) { jest.setSystemTime(T0 + k * 11 * 60 * 1000); for (let i = 0; i < 25; i++) if (await visitorMayOpen('owner', owner)) ok++ }
    expect(ok).toBe(125)
    expect(sent).not.toHaveBeenCalled()
  })
  it('rests every chart at the site-wide number, with one email', async () => {
    let ok = 0
    for (let i = 0; i < 12; i++) if (await siteMayOpen(8)) ok++
    expect(ok).toBe(8)
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent).toHaveBeenCalledWith('site', 8)
  })
  it('counts search engines apart, so they never use up the readers’ day', async () => {
    jest.setSystemTime(T0 + 30 * 60 * 60 * 1000 * 10)
    expect(isCrawler('Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)')).toBe(true)
    expect(isCrawler('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1')).toBe(false)
    let ok = 0
    for (let i = 0; i < CRAWLERS_PER_DAY + 5; i++) if (await siteMayOpen(3, true)) ok++
    expect(ok).toBe(CRAWLERS_PER_DAY)
    expect(sent).toHaveBeenCalledWith('crawler', CRAWLERS_PER_DAY)
    expect(await siteMayOpen(3)).toBe(true)
  })
  it('still answers when the email fails', async () => {
    jest.setSystemTime(T0 + 60 * 60 * 60 * 1000 * 10)
    sent.mockRejectedValueOnce(new Error('mail down'))
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {})
    await siteMayOpen(1)
    expect(await siteMayOpen(1)).toBe(false)
    quiet.mockRestore()
  })
})
