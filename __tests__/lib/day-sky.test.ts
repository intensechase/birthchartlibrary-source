import { BORN, BORN_SIGNS, DAY, LAST, RISING_BLOCKS, clockAt, nameOf, signAt, skyAt } from '@/lib/day-sky'

test('her birth time gives the Big Three on her chart page', () => {
  expect(clockAt(BORN)).toBe('8:30 a.m.')
  expect(BORN_SIGNS.map(nameOf)).toEqual(['Cancer', 'Taurus', 'Leo'])
})

test('the Sun keeps its sign all day; the Moon changes once, just after 9 a.m.', () => {
  const at = Array.from({ length: LAST * 10 + 1 }, (_, k) => skyAt(k / 10).map(signAt))
  expect(new Set(at.map(s => s[0])).size).toBe(1)
  const change = at.findIndex((s, i) => i > 0 && s[1] !== at[i - 1][1])
  expect(clockAt(change / 10)).toBe('9:05 a.m.')
  expect(new Set(at.map(s => s[1])).size).toBe(2)
})

test('all twelve signs rise in order, and the blocks cover the day without gaps', () => {
  expect(DAY).toHaveLength(48)
  expect(new Set(RISING_BLOCKS.map(b => b.sign)).size).toBe(12)
  expect(RISING_BLOCKS[0].from).toBe(0)
  expect(RISING_BLOCKS[RISING_BLOCKS.length - 1].to).toBe(LAST)
  RISING_BLOCKS.slice(1).forEach((b, i) => {
    expect(b.from).toBe(RISING_BLOCKS[i].to)
    expect(b.sign).toBe((RISING_BLOCKS[i].sign + 1) % 12)
  })
})

test('the rising degree crosses from Pisces to Aries without jumping', () => {
  const lon = skyAt(46.5)[2]
  expect(lon > 358 || lon < 9).toBe(true)
})
