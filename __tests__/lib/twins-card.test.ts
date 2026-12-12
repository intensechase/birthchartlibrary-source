import { pickTwinsCard, alsoLine } from '@/lib/share/twins-card'

const sagScoTau = { sun: 'Sagittarius', moon: 'Scorpio', rising: 'Taurus' }
const m = (name: string, shares: string[]) => ({ name, big: shares.filter(s => ['Sun', 'Moon', 'rising'].includes(s)).length, shares })

describe('pickTwinsCard', () => {
  test('all three: "Same chart as", two also names, three filled discs', () => {
    const c = pickTwinsCard(sagScoTau, [m('Aaron Rodgers', ['Sun', 'Moon', 'rising']), m('Brenda Lee', ['Sun', 'Moon', 'rising']), m('Miley Cyrus', ['Sun', 'Moon', 'rising']), m('Fourth', ['Sun', 'Moon', 'rising'])])!
    expect(c.lead).toBe('Same chart as')
    expect(c.top).toBe('Aaron Rodgers')
    expect(c.also).toEqual(['Brenda Lee', 'Miley Cyrus'])
    expect(alsoLine(c.also)).toBe('also Brenda Lee and Miley Cyrus')
    expect(c.discs.map(d => d.shared)).toEqual([true, true, true])
  })

  test('two of three: wording names the pair, the other disc is hollow', () => {
    const c = pickTwinsCard({ sun: 'Sagittarius', moon: 'Aquarius', rising: 'Gemini' }, [m('Billie Eilish', ['Sun', 'Moon']), m('Brian Molko', ['Sun', 'Moon', 'Venus'])])!
    expect(c.lead).toBe('Same Sun and Moon as')
    expect(c.discs.map(d => [d.role, d.shared])).toEqual([['Sun', true], ['Moon', true], ['Rising', false]])
    expect(c.also).toEqual(['Brian Molko'])
  })

  test('also never names someone who shares a different pair', () => {
    const c = pickTwinsCard(sagScoTau, [m('A', ['Sun', 'rising']), m('B', ['Sun', 'Moon']), m('C', ['Sun', 'rising'])])!
    expect(c.lead).toBe('Same Sun and rising as')
    expect(c.also).toEqual(['C'])
  })

  test('one of three and rising wording', () => {
    expect(pickTwinsCard(sagScoTau, [m('A', ['Moon'])])!.lead).toBe('Same Moon as')
    expect(pickTwinsCard(sagScoTau, [m('A', ['rising'])])!.lead).toBe('Same rising sign as')
  })

  test('no rising sign: Sun and Moon is not "Same chart as", two discs only', () => {
    const c = pickTwinsCard({ sun: 'Sagittarius', moon: 'Aquarius' }, [m('Billie Eilish', ['Sun', 'Moon'])])!
    expect(c.lead).toBe('Same Sun and Moon as')
    expect(c.discs).toHaveLength(2)
  })

  test('blocklisted people are skipped, even as the best match', () => {
    const c = pickTwinsCard(sagScoTau, [m('Jeffrey Epstein', ['Sun', 'Moon', 'rising']), m('Billie Joe Armstrong', ['Sun', 'Moon'])])!
    expect(c.top).toBe('Billie Joe Armstrong')
    expect(c.lead).toBe('Same Sun and Moon as')
  })

  test('nothing to share: null', () => {
    expect(pickTwinsCard(sagScoTau, [])).toBeNull()
    expect(pickTwinsCard(sagScoTau, [m('Jeffrey Epstein', ['Sun'])])).toBeNull()
  })
})
