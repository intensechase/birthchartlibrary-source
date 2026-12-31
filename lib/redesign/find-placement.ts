import type { CelebView, VCard } from './celeb-view'

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
const SAME: Record<string, string> = { ascendant: 'rising', asc: 'rising', mc: 'midheaven', houses: 'house', planets: 'planet' }
const SKIP = new Set(['in', 'the', 'my', 'of', 'a', 'on', 'sign', 'is'])
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean)
  .map(w => SAME[w] ?? (ORDINALS.includes(w) ? String(ORDINALS.indexOf(w) + 1) : w.replace(/^(\d+)(st|nd|rd|th)$/, '$1')))

/** The readings on this chart that answer the words typed: every word has to start a word in the title or its line. Titles come first. */
export function findPlacements(view: Pick<CelebView, 'cards'>, text: string, limit = 6): VCard[] {
  const want = words(text).filter(w => !SKIP.has(w))
  if (!want.length || want.join('').length < (/\d/.test(want[0]) ? 1 : 2)) return []
  const starts = (w: string, x: string) => (/^\d+$/.test(w) ? x === w : x.startsWith(w))
  return Object.values(view.cards)
    .map(c => {
      const title = words(c.title), all = [...title, ...words(c.line ?? '')]
      if (!want.every(w => all.some(x => starts(w, x)))) return null
      return { c, rank: starts(want[0], title[0] ?? '') ? 0 : want.every(w => title.some(x => starts(w, x))) ? 1 : 2 }
    })
    .filter((x): x is { c: VCard; rank: number } => !!x)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit).map(x => x.c)
}
