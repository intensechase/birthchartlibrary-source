import { teaser } from '@/lib/teaser'
import readingsFile from '../../content/readings.json'

// Every library placement text, from the git export of the database (scripts/content/export.ts).
const LIBRARY = (readingsFile.readings as { type: string; description?: string }[])
  .filter(r => (r.type === 'planet_sign' || r.type === 'planet_house') && r.description).map(r => r.description!)

describe('teaser', () => {
  it('keeps whole sentences within the word budget', () => {
    expect(teaser('One two three. Four five six. Seven eight nine.', 6, 3)).toBe('One two three. Four five six.')
  })
  it('stops at the first paragraph once it has enough', () => {
    expect(teaser('One two three four.\n\nSecond paragraph.', 45, 4)).toBe('One two three four.')
  })
  it('reads past a short punchline opener', () => {
    expect(teaser('Short one.\n\nThen the explanation goes on here.', 45, 4)).toBe('Short one. Then the explanation goes on here.')
  })
  it('does not split on a mid-sentence ellipsis', () => {
    expect(teaser('People decide... the bright one. Next.', 4, 1)).toBe('People decide... the bright one.')
  })
  it('cuts one overlong sentence at a word', () => {
    const t = teaser(Array.from({ length: 100 }, (_, i) => `w${i}`).join(' ') + '.', 10)
    expect(t).toBe('w0 w1 w2 w3 w4 w5 w6 w7 w8 w9…')
  })
  it('gives every library entry a real opening, shorter than the entry', () => {
    expect(LIBRARY.length).toBe(288)
    for (const text of LIBRARY) {
      const t = teaser(text)
      expect(t.split(' ').length).toBeGreaterThanOrEqual(8)
      expect(t.split(' ').length).toBeLessThanOrEqual(68)
      expect(t.length).toBeLessThan(text.replace(/\s+/g, ' ').length)
    }
  })
})
