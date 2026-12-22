import { celebCard, compareCard, chartCard, blogCard, cleanName, type CelebRow } from '@/lib/share/person-card'
import { topicCard } from '@/lib/share/topic-card'
import { ogCeleb, ogCompare, ogChart, ogBlog } from '@/lib/share/og-url'

const hanks: CelebRow = { name: 'Tom Hanks', sun_sign: 'Cancer', moon_sign: 'Leo', rising_sign: 'Virgo', served: true }
const wilson: CelebRow = { name: 'Rita Wilson', sun_sign: 'Libra', moon_sign: 'Gemini', rising_sign: null, served: true }

describe('celebrity, compare, chart and blog share cards (guide 9)', () => {
  it('draws a served celebrity from the row, with no birth details', () => {
    const c = celebCard(hanks)!
    expect(c.title).toBe('Tom Hanks')
    expect(c.discs.map(d => [d.caption, d.role])).toEqual([['Cancer', 'Sun'], ['Leo', 'Moon'], ['Virgo', 'Rising']])
    expect(JSON.stringify(c)).not.toMatch(/19\d\d|Concord|a\.m\./)
  })
  it('leaves rising off an untimed chart', () => {
    expect(celebCard(wilson)!.discs).toHaveLength(2)
  })
  it('gives the plain card to unserved, blocklisted or bad rows', () => {
    expect(celebCard(null)).toBeNull()
    expect(celebCard({ ...hanks, served: false })).toBeNull()
    expect(celebCard({ ...hanks, name: 'Harvey Weinstein' })).toBeNull()
    expect(celebCard({ ...hanks, sun_sign: 'Nonsense', moon_sign: null, rising_sign: null })).toBeNull()
  })
  it('compares only when both people pass', () => {
    const c = compareCard(hanks, wilson)!
    expect(c.title).toBe('Tom Hanks & Rita Wilson')
    expect(c.discs.map(d => d.role)).toEqual(["Tom Hanks's Sun", "Rita Wilson's Sun"])
    expect(compareCard(hanks, { ...wilson, name: 'Bill Cosby' })).toBeNull()
    expect(compareCard(hanks, null)).toBeNull()
  })
  it('draws a reader chart only while public, rising only with a time', () => {
    const row = { label: 'Kelly', is_public: true, sun: 'Leo', moon: 'Aries', rising: 'Virgo', timed: false }
    expect(chartCard({ ...row, is_public: false })).toBeNull()
    expect(chartCard(row)!.discs.map(d => d.role)).toEqual(['Sun', 'Moon'])
    expect(chartCard({ ...row, timed: true })!.discs).toHaveLength(3)
    expect(chartCard({ ...row, label: null })!.title).toBe('A birth chart')
  })
  it('cleans labels: control characters, bidi marks, long names', () => {
    expect(cleanName('  Ann‮\u0007  Lee  ')).toBe('Ann Lee')
    expect(cleanName('x'.repeat(60))).toHaveLength(40)
  })
  it('blog card from the stored post only', () => {
    expect(blogCard(null)).toBeNull()
    expect(blogCard({ title: 'Mercury Retrograde, Plainly', category: 'Planets' })).toMatchObject({ label: 'Planets', title: 'Mercury Retrograde, Plainly', discs: [], ring: true })
  })
  it('born-on and blog-index topic keys', () => {
    expect(topicCard('born-on/july-9')).toMatchObject({ title: 'Born on July 9', subtitle: 'Cancer Sun' })
    expect(topicCard('born-on/march-21')!.subtitle).toBe('Aries or Pisces Sun')
    expect(topicCard('born-on/february-30')).toBeNull()
    expect(topicCard('born-on/anything goes')).toBeNull()
    expect(topicCard('blog')!.title).toBe('Astrology Articles & Guides')
    expect(topicCard('blog/whatever')).toBeNull()
  })
  it('URLs carry an id, never words', () => {
    expect(ogCeleb('tom-hanks')).toBe('https://birthchartlibrary.com/api/og/celebrity?slug=tom-hanks')
    expect(ogCompare('tom-hanks', 'rita-wilson')).toBe('https://birthchartlibrary.com/api/og/compare?pair=tom-hanks-vs-rita-wilson')
    expect(ogChart('abc', true)).toBe('https://birthchartlibrary.com/api/og/chart?id=abc&sq=1')
    expect(ogBlog('a-post')).toBe('https://birthchartlibrary.com/api/og/blog?slug=a-post')
  })
})
