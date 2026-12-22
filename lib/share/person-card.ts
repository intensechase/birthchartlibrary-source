// What the celebrity, compare, chart and blog share images say (docs/guide/9-share-images.md).
// Rule 1: the URL only names the page (a slug or chart id); every word here comes from the database
// row the route looked up. Words rule: no birth date, time or place, for celebrities or readers.
// Pure functions, so the tests can check them without a database or the renderer.
import { isFeaturable } from '@/lib/social-blocklist'
import { signDisc, isSign, type Card, type CardDisc } from './og-card-data'

// Names and chart labels as one tidy line: no control characters, single spaces, a sane length.
export function cleanName(s: string | null | undefined, max = 40): string {
  const t = (s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}

const bigThree = (sun: unknown, moon: unknown, rising: unknown): CardDisc[] => [
  isSign(sun) ? signDisc(sun, 'Sun') : null,
  isSign(moon) ? signDisc(moon, 'Moon') : null,
  isSign(rising) ? signDisc(rising, 'Rising') : null,
].filter((d): d is CardDisc => !!d)

export type CelebRow = { name: string; sun_sign: string | null; moon_sign: string | null; rising_sign: string | null; served: boolean }

// A served page (quality bio + chart) and not on the social blocklist; otherwise null = plain card.
export function celebCard(r: CelebRow | null): Card | null {
  if (!r || !r.served || !isFeaturable(r.name)) return null
  const name = cleanName(r.name)
  const discs = bigThree(r.sun_sign, r.moon_sign, r.rising_sign)
  if (!name || !discs.length) return null
  return { label: 'Celebrity birth chart', title: name, subtitle: '', discs }
}

// "Tom Hanks" -> "Hanks" for a disc's small line when the full name is long.
const shortName = (n: string) => (n.length <= 16 ? n : n.split(' ').pop() ?? n)

export function compareCard(a: CelebRow | null, b: CelebRow | null): Card | null {
  if (!a || !b || !celebCard(a) || !celebCard(b) || !isSign(a.sun_sign) || !isSign(b.sun_sign)) return null
  const na = cleanName(a.name), nb = cleanName(b.name)
  return {
    label: 'Birth chart comparison',
    title: `${na} & ${nb}`,
    subtitle: '',
    discs: [signDisc(a.sun_sign, `${shortName(na)}'s Sun`), signDisc(b.sun_sign, `${shortName(nb)}'s Sun`)],
  }
}

// A reader's saved chart: only when they made it public. Their label is theirs to show; the signs
// come from the stored chart; the rising sign only with a birth time.
export type ChartRow = { label: string | null; is_public: boolean; sun: string | null; moon: string | null; rising: string | null; timed: boolean }
export function chartCard(r: ChartRow | null): Card | null {
  if (!r || !r.is_public) return null
  const discs = bigThree(r.sun, r.moon, r.timed ? r.rising : null)
  if (!discs.length) return null
  return { label: 'Birth chart', title: cleanName(r.label) || 'A birth chart', subtitle: '', discs }
}

export type BlogRow = { title: string; category: string | null }
export function blogCard(r: BlogRow | null): Card | null {
  if (!r) return null
  const title = cleanName(r.title, 110)
  if (!title) return null
  return { label: cleanName(r.category, 30) || 'Birth Chart Library', title, subtitle: '', discs: [], ring: true }
}
