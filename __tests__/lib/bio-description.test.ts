import { bioDescription } from '@/lib/bio-description'

describe('bioDescription', () => {
  it('returns null for an empty bio', () => {
    expect(bioDescription(null)).toBeNull()
    expect(bioDescription('')).toBeNull()
  })

  it('keeps whole sentences within 200 characters', () => {
    const bio = 'On the morning of September 11, 2001, Gerard Way was heading into Manhattan. He was 24, a School of Visual Arts graduate who had not made it as a comic artist, and he has said he watched the towers fall from a dock on the Hudson River. "Something just clicked."'
    expect(bioDescription(bio)).toBe('On the morning of September 11, 2001, Gerard Way was heading into Manhattan.')
  })

  it('adds a second sentence when it fits', () => {
    expect(bioDescription('Born in Leeds in 1980, she sang in pubs. Her first album came out in 2008.'))
      .toBe('Born in Leeds in 1980, she sang in pubs. Her first album came out in 2008.')
  })

  it('keeps a sentence that ends inside a quote together with the quote mark', () => {
    expect(bioDescription('"I just wanted to play," he said after the game on Sunday night. Then he left.'))
      .toBe('"I just wanted to play," he said after the game on Sunday night. Then he left.')
  })

  it('does not split on decimals or initials followed by lowercase', () => {
    const d = bioDescription('The Sun squares it at 0.4 degrees, close to exact, in his chart today. More text here.')
    expect(d?.startsWith('The Sun squares it at 0.4 degrees, close to exact, in his chart today.')).toBe(true)
  })

  it('uses a long first sentence whole rather than cutting it', () => {
    const long = 'A'.repeat(250) + ' ends here.'
    expect(bioDescription(`${long} Next.`)).toBe(long)
  })

  it('collapses paragraph breaks', () => {
    expect(bioDescription('First paragraph sentence that is long enough.\n\nSecond one.'))
      .toBe('First paragraph sentence that is long enough. Second one.')
  })
})
