import { CHANGES, FIRST, LAST, TOWARD, monthIn, nextStay, nodeMonth, signAt } from '@/lib/north-node'
import { decorate } from '@/lib/blog/lesson-decor'

const m = (y: number, month: number) => y * 12 + month - 1
test('each change moves to a sign next door, and dates are in order', () => {
  for (let i = 1; i < CHANGES.length; i++) {
    expect([1, 11]).toContain((CHANGES[i][1] - CHANGES[i - 1][1] + 12) % 12)
    expect(CHANGES[i][0] > CHANGES[i - 1][0]).toBe(true)
  }
})
test('a birth month gives the right pair', () => {
  expect(nodeMonth(m(1907, 7)).north).toEqual([3])
  expect(nodeMonth(m(1990, 7))).toMatchObject({ north: [10], south: [4], note: '', from: 'May 22, 1989', to: 'November 18, 1990' })
  expect(nodeMonth(m(1986, 4)).north).toEqual([1, 0])
  expect(nodeMonth(m(1986, 5)).note).toContain('between May 5 and May 8')
})
test('the ring always turns backward and sits in the sign it names', () => {
  for (let k = m(FIRST, 1); k <= m(LAST, 12); k++) {
    const a = nodeMonth(k)
    if (k > m(FIRST, 1)) expect(a.lon).toBeLessThan(nodeMonth(k - 1).lon)
    expect([k, a.north.includes(Math.floor((((a.lon % 360) + 360) % 360) / 30))]).toEqual([k, true])
  }
})
test('a tapped sign goes to a month with the North Node in it', () => {
  for (let s = 0; s < 12; s++) for (const near of [m(1900, 1), m(1990, 7), m(2030, 12)]) expect(nodeMonth(monthIn(s, near)).north).toEqual([s])
})
test('the sign list gets its discs, and other text is left alone', () => {
  const out = decorate('north-node-astrology-meaning', '<ul>\n<li><strong>North Node in Aries</strong> (South in Libra): x</li>\n<li><strong>North Node in <a href="/zodiac-signs/taurus">Taurus</a></strong>: y</li></ul><p>Something else</p>')
  expect(out.match(/hcoin/g)).toHaveLength(2)
  expect(out).toContain('<p>Something else</p>')
})
test('the button goes to the next sign the node settles in, then stops at the last year', () => {
  // In these two months it only dipped into the next sign and stepped back, so that sign is still the next one.
  const dips = [m(1945, 12), m(1986, 4)]
  for (let k = m(FIRST, 1); k <= m(LAST, 12); k++) {
    const to = nextStay(k), end = signAt(Date.UTC(Math.floor(k / 12), k % 12 + 1, 1) - 1)
    if (to === null) { expect(k).toBeGreaterThan(m(LAST - 2, 1)); continue }
    expect(to).toBeGreaterThan(k)
    expect([k, nodeMonth(to).north]).toEqual([k, [dips.includes(k) ? end : (end + 11) % 12]])
  }
})
test('twelve lines, one for each sign', () => expect(TOWARD).toHaveLength(12))
test('the mean and true node picture lands before its paragraph', () => {
  expect(decorate('north-node-astrology-meaning', '<p>It is one of two ways to calculate it. The <strong>mean node</strong> averages out the wobble.</p>')).toContain('Mean node</b>')
})
