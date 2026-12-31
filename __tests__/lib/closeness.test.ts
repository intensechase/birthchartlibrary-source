import { closeness } from '@/lib/closeness'

const best = (typed: string, names: string[]) => [...names].sort((a, b) => closeness(typed, b) - closeness(typed, a))[0]

describe('misspelled names', () => {
  it('counts every typed word, not only the first name', () => {
    expect(best('stephen forrest', ['stephen curry', 'stephen king', 'steven forrest'])).toBe('steven forrest')
    expect(best('liz green', ['liz taylor', 'liz greene', 'al green'])).toBe('liz greene')
    expect(best('tom hanx', ['tom cruise', 'tom hanks', 'hank aaron'])).toBe('tom hanks')
    expect(best('einstien', ['albert einstein', 'gertrude stein'])).toBe('albert einstein')
  })
  it('is 1 for the same words, 0 for nothing', () => {
    expect(closeness('steven forrest', 'steven forrest')).toBe(1)
    expect(closeness('', 'steven forrest')).toBe(0)
  })
})
