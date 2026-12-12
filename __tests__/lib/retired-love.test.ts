import { RETIRED_LOVE, loveLive } from '@/lib/retired-love'
import { exportedTexts } from '../../scripts/content/site-texts-file'
// The love articles live in site_texts (12/11); content/site-texts.json is their git copy.
const ARTICLES = exportedTexts('love')
import { coupleHref } from '@/lib/couple-slugs'
import { tierLabel } from '@/lib/tier'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// First day of each sign, ordinary dates. A birthday within a day of a change is
// left to the engine: the true boundary moves with the year and the hour.
const STARTS: [string, number, number][] = [['Aquarius', 1, 20], ['Pisces', 2, 19], ['Aries', 3, 21], ['Taurus', 4, 20], ['Gemini', 5, 21], ['Cancer', 6, 21], ['Leo', 7, 23], ['Virgo', 8, 23], ['Libra', 9, 23], ['Scorpio', 10, 23], ['Sagittarius', 11, 22], ['Capricorn', 12, 22]]
const signOf = (m: number, d: number) => STARTS.reduce((r, [s, a, b]) => (m > a || (m === a && d >= b) ? s : r), 'Capricorn')
const onEdge = (m: number, d: number) => STARTS.some(([, a, b]) => a === m && Math.abs(b - d) <= 1)

describe('love articles', () => {
  it('never pairs a birth date with the wrong sign', () => {
    const re = /(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)(?: Sun)?,? (?:born )?(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), \d{4}/g
    const wrong: string[] = []
    for (const [slug, a] of Object.entries(ARTICLES)) {
      if (!loveLive(slug)) continue
      for (const m of JSON.stringify(a).matchAll(re)) {
        const mo = MONTHS.indexOf(m[2]) + 1, d = Number(m[3])
        if (!onEdge(mo, d) && signOf(mo, d) !== m[1]) wrong.push(`${slug}: ${m[0]}`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('links a retired couple to the compare page', () => {
    for (const slug of Object.keys(RETIRED_LOVE)) expect(ARTICLES[slug]).toBeDefined()
    expect(coupleHref('zoe-saldana', 'marco-perego')).toBe('/love/zoe-saldana-and-marco-perego')
    // Restored 2026-12-06 with signs from Astro-Databank.
    expect(coupleHref('taylor-swift', 'travis-kelce')).toBe('/love/taylor-swift-and-travis-kelce')
  })
})

describe('sign pair label', () => {
  it('uses words, never letters', () => {
    expect([90, 72, 60, 47, 20].map(tierLabel)).toEqual(['Easy', 'Easy', 'Mixed', 'Takes work', 'Takes work'])
  })
})
