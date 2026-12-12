import { leanView, takeExtras, withExtras } from '@/lib/redesign/card-texts'
import { versionOf } from '@/lib/redesign/card-texts-version'
import type { CelebView, VCard } from '@/lib/redesign/celeb-view'

const card = (key: string, people?: string): VCard => ({
  key, title: key, disc: { color: '#fff' }, chips: [],
  parts: [
    { head: `What ${key} is`, text: `About ${key}.`, more: { href: `/astrology-planets/${key}`, label: `All about ${key}` } },
    { head: `${key} here`, text: `Reading for ${key}.` },
  ],
  ...(people ? { people: { title: 'Also', list: [{ name: people, slug: people }] } } : {}),
} as VCard)

const view = (wholeSign = true): CelebView => ({
  name: 'Test', cards: { sun: card('sun', 'a'), moon: card('moon') },
  ...(wholeSign ? { wholeSign: { bodies: [], cusps: [1], fortuneHouse: 2, standsOut: [], cards: { sun: card('sun', 'b') } } } : {}),
} as unknown as CelebView)

describe('card texts on demand (12/11)', () => {
  it('lean view keeps the library links, drops texts and the Whole Sign layer', () => {
    const lean = leanView(view())
    expect(lean.lazyTexts).toBe(true)
    expect(lean.hasWholeSign).toBe(true)
    expect(lean.wholeSign).toBeUndefined()
    expect(lean.cards.sun.parts).toEqual([])
    expect(lean.cards.sun.links).toEqual([{ href: '/astrology-planets/sun', label: 'All about sun' }])
    expect(JSON.stringify(lean)).not.toContain('Reading for')
  })

  it('lean view + the API extras give back exactly the original view', () => {
    for (const ws of [true, false]) {
      const full = view(ws)
      expect(withExtras(leanView(full), takeExtras(full))).toEqual(full)
    }
  })

  it('no Whole Sign flag when the chart has no Whole Sign layer', () => {
    expect(leanView(view(false)).hasWholeSign).toBeUndefined()
  })

  it('version ignores the random people lists but sees any text change', () => {
    const a = view(), b = view()
    b.cards.sun = card('sun', 'someone-else')
    expect(versionOf({ main: takeExtras(a) })).toBe(versionOf({ main: takeExtras(b) }))
    const c = view(); c.cards.moon.parts[1].text = 'Edited.'
    expect(versionOf({ main: takeExtras(c) })).not.toBe(versionOf({ main: takeExtras(a) }))
  })
})
