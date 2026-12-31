import { promises as dns } from 'dns'
import { isRealCrawler } from '@/lib/crawler'

const BING = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'
const ask = (ua: string, ip: string) => isRealCrawler({ headers: { 'user-agent': ua, 'cf-connecting-ip': ip } })
const names = (reverse: string[], back: string) => {
  const r = jest.spyOn(dns, 'reverse').mockResolvedValue(reverse)
  jest.spyOn(dns, 'lookup').mockResolvedValue([{ address: back, family: 4 }] as never)
  return r
}
afterEach(() => jest.restoreAllMocks())

describe('search engines have to prove it', () => {
  it('Bing from a Bing address is Bing, and is asked once', async () => {
    const r = names(['msnbot-157-55-39-1.search.msn.com'], '157.55.39.1')
    expect(await ask(BING, '157.55.39.1')).toBe(true)
    expect(await ask(BING, '157.55.39.1')).toBe(true)
    expect(r).toHaveBeenCalledTimes(1)
  })
  it('the name alone is not enough', async () => {
    names(['host.example.com'], '1.1.1.1')
    expect(await ask(BING, '1.1.1.1')).toBe(false)
  })
  it('a made-up DNS name that does not lead back is refused, and so is a look-alike', async () => {
    names(['msnbot.search.msn.com'], '157.55.39.1')
    expect(await ask(BING, '2.2.2.2')).toBe(false)
    names(['msnbot.search.msn.com.evil.net'], '3.3.3.3')
    expect(await ask(BING, '3.3.3.3')).toBe(false)
  })
  it('one engine can not pass as another, and a browser is never looked up', async () => {
    const r = names(['crawl-1.googlebot.com'], '4.4.4.4')
    expect(await ask(BING, '4.4.4.4')).toBe(false)
    r.mockClear()
    expect(await ask('Mozilla/5.0 (iPhone) Safari/604.1', '5.5.5.5')).toBe(false)
    expect(r).not.toHaveBeenCalled()
  })
  it('DNS down: a visitor for now', async () => {
    jest.spyOn(dns, 'reverse').mockRejectedValue(new Error('down'))
    expect(await ask(BING, '6.6.6.6')).toBe(false)
  })
})
