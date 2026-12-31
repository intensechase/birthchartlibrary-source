import { getClientIp, getFullIp, limitKeyOf } from '@/lib/request'
import { isBareEmail, isClockTime, isRealDate } from '@/lib/validate'
import { scrubSentryEvent } from '@/lib/sentry-scrub'

describe('limits count one visitor once', () => {
  it('every address in one IPv6 home is one visitor, and the neighbors are another', () => {
    const home = limitKeyOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd')
    expect(home).toBe('2001:db8:1:2::/64')
    expect(limitKeyOf('2001:0DB8:0001:0002::1')).toBe(home)
    expect(limitKeyOf('2001:db8:1:3::1')).not.toBe(home)
    expect(limitKeyOf('2001:db8::1')).toBe('2001:db8:0:0::/64')
  })
  it('IPv4 stays whole, also when written inside IPv6', () => {
    expect(limitKeyOf('203.0.113.9')).toBe('203.0.113.9')
    expect(limitKeyOf('::ffff:203.0.113.9')).toBe('203.0.113.9')
    expect(limitKeyOf('unknown')).toBe('unknown')
  })
  it('the sign-in log keeps the full address', () => {
    const req = { headers: { 'cf-connecting-ip': '2001:db8:1:2:3:4:5:6' } }
    expect(getFullIp(req)).toBe('2001:db8:1:2:3:4:5:6')
    expect(getClientIp(req)).toBe('2001:db8:1:2::/64')
  })
})

describe('what a form may send', () => {
  it('one bare email address', () => {
    for (const ok of ['a@b.com', "o'brien+x@mail.example.co.uk", 'x_y@xn--bcher-kva.xn--p1ai']) expect(isBareEmail(ok)).toBe(true)
    for (const no of ['a@b.com,c@d.com', 'name <a@b.com>', 'x<a@b.com>', 'a@b', 'a b@c.com', 'a@b.com\n', '']) expect(isBareEmail(no)).toBe(false)
  })
  it('real dates and clock times', () => {
    expect(isRealDate('2024-02-29')).toBe(true)
    for (const no of ['2023-02-29', '2023-13-01', '2023-1-1', 20230101, null]) expect(isRealDate(no)).toBe(false)
    expect(isClockTime('23:59')).toBe(true)
    for (const no of ['24:00', '9:00', '12:00:00', {}, '']) expect(isClockTime(no)).toBe(false)
  })
})

it('error reports never carry a key from an email link', () => {
  const e = scrubSentryEvent({
    request: { url: 'https://x.com/course?confirm=SECRET1&a=1', query_string: 'token=SECRET2&s=SECRET3&signs=leo' },
    breadcrumbs: [{ data: { url: '/email-off?u=1&s=SECRET4', to: '/course?stop=SECRET5' } }],
  } as never, {})
  expect(JSON.stringify(e)).not.toContain('SECRET')
  expect(JSON.stringify(e)).toContain('signs=leo')
})
