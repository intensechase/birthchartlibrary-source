import { topicCard } from '@/lib/share/topic-card'
import { LOVE_TITLES } from '@/lib/share/love-titles'
import { exportedTexts } from '../../scripts/content/site-texts-file'
import type { Article } from '@/lib/content/love'
// The love articles live in site_texts (12/11); content/site-texts.json is their git copy.
const ARTICLES = exportedTexts<Article>('love')
import { PLANET_SLUG_LIST } from '@/lib/constants'
import { ANIMALS } from '@/lib/chinese-zodiac'
import { ogTopic } from '@/lib/share/og-url'

const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']

describe('topic share card lookups', () => {
  it('names every page that links to it', () => {
    const keys = ['signs', 'rising', 'compat', 'chinese', 'glossary', 'birth-chart', 'love/couples']
    for (const s of SIGNS) keys.push(`sign/${s}`, `rising/${s}`, `compat/${s}`)
    for (const a of SIGNS) for (const b of SIGNS) keys.push(`compat/${a}-and-${b}`)
    for (let h = 1; h <= 12; h++) keys.push(`house/${h}`)
    for (const a of ['conjunction', 'sextile', 'square', 'trine', 'opposition']) keys.push(`aspect/${a}`)
    for (const p of PLANET_SLUG_LIST) {
      keys.push(`planet/${p}`)
      for (const s of SIGNS) keys.push(`interp/${p}-in-${s}`)
      for (let h = 1; h <= 12; h++) keys.push(`interp/${p}-in-house-${h}`)
    }
    for (const a of ANIMALS) keys.push(`chinese/${a.toLowerCase()}`)
    for (const y of [1900, 1984, 2024, 2100]) keys.push(`chinese-year/${y}`)
    for (const slug of Object.keys(ARTICLES)) keys.push(`love/${slug}`)
    const missing = keys.filter(k => !topicCard(k))
    expect(missing).toEqual([])
  })

  it('reads the planet page key the way the planet page builds it', () => {
    expect(topicCard('planet/north-node')?.title).toBe('North Node')
    expect(topicCard('interp/north-node-in-house-12')?.title).toBe('North Node in the 12th House')
  })

  it('never draws words from the URL', () => {
    for (const k of ['', 'sign/hacked', 'aspect/constructor', 'aspect/__proto__', 'love/constructor', 'love/toString',
      'house/13', 'house/0', 'house/1.5', 'chinese-year/3000', 'interp/sun-in-house-13', 'compat/leo-and-hacked', 'nope/leo']) {
      expect(topicCard(k)).toBeNull()
    }
  })

  it('takes only digits for the glossary count', () => {
    expect(topicCard('glossary', '59')?.subtitle).toBe('59 Terms Defined')
    expect(topicCard('glossary', 'buy now')?.subtitle).toBe('Every term in plain words')
    expect(topicCard('glossary', '12345')?.subtitle).toBe('Every term in plain words')
  })

  it('orders love discs as the title names the signs', () => {
    const c = topicCard('love/taylor-swift-and-travis-kelce')!
    expect(c.title).toBe('Taylor Swift & Travis Kelce')
    expect(c.discs.map(d => d.icon)).toEqual(['sagittarius', 'libra'])
  })

  it('love titles match the articles (run scripts/build-love-titles.ts if this fails)', () => {
    expect(Object.keys(ARTICLES).length).toBeGreaterThan(100) // the export exists
    const expected = Object.fromEntries(Object.entries(ARTICLES).map(([slug, a]) => [slug, { title: a.title, ...(a.sign1 ? { sign1: a.sign1 } : {}), ...(a.sign2 ? { sign2: a.sign2 } : {}) }]))
    expect(LOVE_TITLES).toEqual(expected)
  })

  it('builds the page URL with the key only', () => {
    expect(ogTopic('sign/leo')).toBe('https://birthchartlibrary.com/api/og/topic?k=sign/leo')
    expect(ogTopic('glossary', 59)).toBe('https://birthchartlibrary.com/api/og/topic?k=glossary&n=59')
  })
})
