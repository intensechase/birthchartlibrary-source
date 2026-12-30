// What the topic share card (/api/og/topic) says, looked up from a page key such as "sign/leo".
// Guide 9 rule 1 (docs/guide/9-share-images.md): a share image never draws words typed into its URL,
// or anyone could make a Birth Chart Library image that says anything. The URL names a page; the words
// come from here. Unknown keys get null and the route draws the plain branded card.
// Edge-safe: only small data modules (no reading texts, no database).
import { PLANETS } from '@/lib/interpretations/planets'
import { HOUSES } from '@/lib/interpretations/houses'
import { SIGNS } from '@/lib/interpretations/signs'
import { ASPECTS, natureAspect } from '@/lib/interpretations/aspects'
import { BODY_ICON, DISC, GROUP_COLOR } from '@/lib/redesign/astro'
import { ANIMALS, getChineseZodiac } from '@/lib/chinese-zodiac'
import type { IconName } from '@/lib/icons/paths'
import { LOVE_TITLES } from './love-titles'
import { parseMonthDay, sunSignOf } from '@/lib/sun-sign-dates'

import type { Card, CardDisc } from './og-card-data'
export type { CardDisc }
export type TopicCard = Card

const SIGN_NAMES = Object.keys(SIGNS)
const signName = (slug: string) => SIGN_NAMES.find(s => s.toLowerCase() === slug.toLowerCase()) ?? null
const signDisc = (name: string): CardDisc => ({ color: GROUP_COLOR[SIGNS[name].element], icon: name.toLowerCase() as IconName })
const planetDisc = (key: string): CardDisc => ({ color: DISC[key], icon: BODY_ICON[key] })
const houseDisc = (h: number): CardDisc => ({ color: '#C9CFEA', text: String(h) })
const STAR: CardDisc = { color: '#1F2650', star: true }
const ordinal = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`)
const planetKey = (slug: string) => {
  const k = slug.toUpperCase().replace(/-/g, '_')
  return PLANETS[k] && DISC[k] ? k : null
}

// `n` is the one number a page may pass (the glossary's live term count). Digits only, so it can't
// carry a message.
export function topicCard(key: string, n?: string | null): TopicCard | null {
  const cut = key.indexOf('/')
  const kind = cut < 0 ? key : key.slice(0, cut)
  const rest = cut < 0 ? '' : key.slice(cut + 1)
  const num = n && /^\d{1,4}$/.test(n) ? n : null

  switch (kind) {
    case 'signs':
      return { label: 'Birth Chart Library', title: 'Zodiac Signs', subtitle: 'Complete Guide to All 12 Signs', discs: [], ring: true }
    case 'sign': {
      const s = signName(rest); if (!s) return null
      return { label: 'Zodiac Sign', title: s, subtitle: `${SIGNS[s].element} Sign · ${SIGNS[s].ruledBy}`, discs: [signDisc(s)] }
    }
    case 'rising': {
      if (!rest) return { label: 'Birth Chart Library', title: 'Rising Signs', subtitle: 'All 12 Ascendants', discs: [], ring: true }
      const s = signName(rest); if (!s) return null
      return { label: 'Rising Sign', title: `${s} Rising`, subtitle: 'The first impression', discs: [planetDisc('RISING'), signDisc(s)] }
    }
    case 'moon':
      return { label: 'Birth Chart Library', title: 'Moon Signs', subtitle: 'What you need, sign by sign', discs: [], ring: true }
    case 'planet': {
      const k = planetKey(rest); if (!k) return null
      return { label: 'Astrology Planet', title: PLANETS[k].name, subtitle: 'Planet in Astrology', discs: [planetDisc(k)] }
    }
    case 'house': {
      const h = Number(rest); if (!Number.isInteger(h) || h < 1 || h > 12) return null
      return { label: 'Astrology House', title: HOUSES[h].name, subtitle: `House ${h} of the Natal Chart`, discs: [houseDisc(h)] }
    }
    case 'aspect': {
      if (!Object.hasOwn(ASPECTS, rest)) return null
      const a = ASPECTS[rest]
      return { label: 'Astrology Aspect', title: a.name, subtitle: `${a.degree}° apart: ${natureAspect(a.nature)}`, discs: [{ color: '#C3CBFF', icon: rest as IconName }] }
    }
    case 'interp': {
      const house = rest.match(/^(.+?)-in-house-(\d+)$/)
      const sign = rest.match(/^(.+?)-in-([a-z]+)$/)
      if (house) {
        const k = planetKey(house[1]); const h = Number(house[2])
        if (!k || h < 1 || h > 12) return null
        return { label: 'Interpretation', title: `${PLANETS[k].name} in the ${ordinal(h)} House`, subtitle: 'Planet in house', discs: [planetDisc(k), houseDisc(h)] }
      }
      if (sign) {
        const k = planetKey(sign[1]); const s = signName(sign[2])
        if (!k || !s) return null
        return { label: 'Interpretation', title: `${PLANETS[k].name} in ${s}`, subtitle: 'Planet in sign', discs: [planetDisc(k), signDisc(s)] }
      }
      return null
    }
    case 'compat': {
      if (!rest) return { label: 'Birth Chart Library', title: 'Zodiac Compatibility', subtitle: 'All 78 Sign Pairings', discs: [], ring: true }
      const pair = rest.match(/^([a-z]+)-and-([a-z]+)$/)
      if (pair) {
        const a = signName(pair[1]); const b = signName(pair[2]); if (!a || !b) return null
        return { label: 'Compatibility', title: `${a} & ${b}`, subtitle: 'Zodiac Compatibility Guide', discs: [signDisc(a), signDisc(b)] }
      }
      const s = signName(rest); if (!s) return null
      return { label: 'Zodiac Compatibility', title: `${s} Compatibility`, subtitle: `${SIGNS[s].element} · ${SIGNS[s].modality}`, discs: [signDisc(s)] }
    }
    case 'chinese': {
      if (!rest) return { label: 'Birth Chart Library', title: 'Chinese Zodiac', subtitle: 'All 12 Animals & Elements', discs: [STAR] }
      const animal = ANIMALS.find(x => x.toLowerCase() === rest.toLowerCase()); if (!animal) return null
      return { label: 'Chinese Zodiac', title: `Year of the ${animal}`, subtitle: 'Chinese Zodiac Sign', discs: [STAR] }
    }
    case 'chinese-year': {
      const y = Number(rest); if (!Number.isInteger(y) || y < 1900 || y > 2100) return null
      const { animal, element } = getChineseZodiac(y)
      return { label: 'Chinese Zodiac', title: `${y}: Year of the ${element} ${animal}`, subtitle: 'Chinese Zodiac', discs: [STAR] }
    }
    case 'glossary':
      return { label: 'Birth Chart Library', title: 'Astrology Glossary', subtitle: num ? `${num} Terms Defined` : 'Every term in plain words', discs: [STAR] }
    case 'birth-chart':
      return { label: 'Birth Chart Library', title: 'Your Birth Chart', subtitle: 'Free, read plainly', discs: [planetDisc('SUN'), planetDisc('MOON'), planetDisc('RISING')] }
    case 'saturn-return':
      return { label: 'Free calculator', title: 'Saturn Return Calculator', subtitle: 'Your exact dates, from your birth date', discs: [planetDisc('SATURN')] }
    case 'born-on': {
      // "born-on/march-21": the date and its usual Sun sign; a cusp day shows both signs.
      const d = parseMonthDay(rest)
      if (!d) return null
      const { sign, other } = sunSignOf(d.month, d.day)
      return { label: 'Born on this day', title: `Born on ${d.label}`, subtitle: other ? `${sign} or ${other} Sun` : `${sign} Sun`, discs: (other ? [sign, other] : [sign]).map(signDisc) }
    }
    case 'blog':
      return rest ? null : { label: 'Birth Chart Library', title: 'Astrology Articles & Guides', subtitle: 'Read plainly', discs: [STAR] }
    case 'love': {
      if (rest === 'couples') return { label: 'Birth Chart Library', title: 'Celebrity Couples', subtitle: 'Real charts compared', discs: [planetDisc('VENUS')] }
      if (!Object.hasOwn(LOVE_TITLES, rest)) return null
      const a = LOVE_TITLES[rest]
      // "Zendaya & Tom Holland: What Their Birth Charts Say..." -> title before the colon, rest under it.
      const [head, ...tail] = a.title.split(': ')
      // Discs in the order the title names the signs (Taylor Swift's article stores Kelce's sign first).
      const signs = [a.sign1, a.sign2].filter((s): s is string => !!s && !!SIGNS[s])
      const at = (s: string) => { const i = a.title.indexOf(s); return i < 0 ? 999 : i }
      signs.sort((x, y) => at(x) - at(y))
      return { label: 'Love & Astrology', title: head, subtitle: tail.join(': '), discs: signs.length ? signs.map(signDisc) : [planetDisc('VENUS')] }
    }
  }
  return null
}

export const ALL_SIGNS = SIGN_NAMES
