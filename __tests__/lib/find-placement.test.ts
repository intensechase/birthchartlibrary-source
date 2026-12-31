import { findPlacements } from '@/lib/redesign/find-placement'

const card = (key: string, title: string, line?: string) => ({ key, title, line, disc: {}, chips: [], parts: [] }) as any
const view = { cards: Object.fromEntries([
  card('sun', 'Sun', 'Sun in Leo, 7th house'), card('venus', 'Venus', 'Venus in Leo, 7th house'), card('rising', 'Rising', 'Aquarius rising'),
  card('midheaven', 'Midheaven', 'Scorpio'), card('house-1', '1st house', 'Aquarius'), card('house-7', '7th house', 'Leo'), card('house-11', '11th house', 'Sagittarius'),
  card('leo', 'Leo', 'Fire, fixed'), card('sun-square-moon', 'Sun square Moon'),
].map(c => [c.key, c])) }
const keys = (q: string) => findPlacements(view, q).map(c => c.key)

it('finds a planet, a house, or a sign, the plain answer first', () => {
  expect(keys('venus')[0]).toBe('venus')
  expect(keys('Ven')[0]).toBe('venus')
  expect(keys('leo')[0]).toBe('leo')
  for (const q of ['7th house', 'seventh house', 'house 7', '7']) expect(keys(q)[0]).toBe('house-7')
  expect(keys('1')).toEqual(['house-1']) // not the 11th
})
it('understands the way people ask', () => {
  expect(keys('my venus in leo')[0]).toBe('venus')
  expect(keys('ascendant')[0]).toBe('rising')
  expect(keys('MC')[0]).toBe('midheaven')
  expect(keys('sun moon')).toEqual(['sun-square-moon'])
})
it('says nothing for nothing', () => { for (const q of ['', ' ', 'v', 'the', 'pizza']) expect(keys(q)).toEqual([]) })
