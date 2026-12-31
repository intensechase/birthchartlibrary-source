import { CRAWLERS_PER_DAY, PAGES_PER_VISITOR, PER_VISITOR, SITE_LISTS, siteMayOpen, visitorMayBrowse, visitorMayOpen, visitorMaySearch } from '@/lib/library-limits'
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
    let ok = 0
    for (let i = 0; i < CRAWLERS_PER_DAY + 5; i++) if (await siteMayOpen(3, true)) ok++
    expect(ok).toBe(CRAWLERS_PER_DAY)
    expect(sent).toHaveBeenCalledWith('crawler', CRAWLERS_PER_DAY)
    expect(await siteMayOpen(3)).toBe(true)
  })
  it('lists stop for one visitor at 100 pages, and for everyone at the site-wide number, with one email', async () => {
    jest.setSystemTime(T0 + 90 * 24 * 60 * 60 * 1000)
    let one = 0
    for (let i = 0; i < PAGES_PER_VISITOR + 5; i++) if (await visitorMayBrowse('one')) one++
    expect(one).toBe(PAGES_PER_VISITOR)
    let all = one
    for (let i = 0; i < SITE_LISTS.browse; i++) if (await visitorMayBrowse(`v${i}`)) all++
    expect(all).toBe(SITE_LISTS.browse)
    expect(sent).toHaveBeenCalledTimes(1)
    expect(sent).toHaveBeenCalledWith('lists', SITE_LISTS.browse)
    expect(await visitorMaySearch('one')).toBe(true) // typing a name is counted apart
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
