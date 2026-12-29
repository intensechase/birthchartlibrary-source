// Reads the aspect claims in a bio ("Uranus, conjunct Neptune") and checks them against
// the chart with the site's own orbs. Added 12/29/2026: the bio gate checked signs and
// houses but never aspects, and wrong ones were live.
import { ASPECTS, natalOrb } from '@/lib/interpretations/aspects'
import { aspectAllDay, type Span } from '@/lib/day-span'

const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'North Node', 'Chiron']
const BODY = `(?:${BODIES.join('|')})`
const DET = '(?:(?:the|his|her|their|its|both|that|same)\\s+)*'
const LIST = `${DET}${BODY}(?:(?:,\\s*and|,|\\s+and)\\s+${DET}${BODY})*`
const WORDS: [string, string][] = [
  ['conjunction', 'conjunct(?:s|ion)?'], ['trine', 'trines?'], ['square', 'squares?'],
  ['sextile', 'sextiles?'], ['opposition', 'opposite|opposes|opposition'],
]
const bodiesIn = (s: string) => s.match(new RegExp(`\\b${BODY}\\b`, 'g')) ?? []

export interface AspectClaim { type: string; a: string; b: string; text: string }

/** Claims that name both bodies, plus the clauses a person has to read. */
export function aspectClaims(text: string): { claims: AspectClaim[]; unread: string[] } {
  const claims: AspectClaim[] = [], unread: string[] = []
  for (const clause of text.replace(/\s+/g, ' ').split(/[.;:!?]\s*/)) {
    const found = WORDS.flatMap(([type, word]) => [...clause.matchAll(new RegExp(`\\b(?:${word})\\b`, 'g'))].map(m => ({ type, at: m.index!, len: m[0].length })))
      .sort((x, y) => x.at - y.at)
    let last: { subjects: string[]; objectEnd: number } | null = null
    for (const f of found) {
      const before = clause.slice(0, f.at), after = clause.slice(f.at + f.len)
      // The nearest named body (or list of them) before the word, and the first one just after it.
      const left = before.match(new RegExp(`(${LIST})((?:(?!\\b${BODY}\\b).){0,90})$`))
      const right = after.match(new RegExp(`^(?:, an? [^,]{0,70},)?(?:(?!\\b${BODY}\\b)[^,]){0,25}?\\s(${LIST})\\b`))
      if (left && right) {
        // "Venus makes a sextile to Jupiter and a trine to Neptune": still Venus, not Jupiter.
        const same: boolean = !!last && before.length - left[2].length === last.objectEnd && !/\b(?:which|that|who)\b/.test(left[2])
        const subjects: string[] = same ? last!.subjects : bodiesIn(left[1])
        for (const a of subjects) for (const b of bodiesIn(right[1])) if (a !== b) claims.push({ type: f.type, a, b, text: clause.trim() })
        last = { subjects, objectEnd: f.at + f.len + right[0].length }
      } else if (bodiesIn(clause).length) unread.push(clause.trim())
    }
  }
  return { claims, unread: [...new Set(unread)] }
}

const key = (b: string) => b.toUpperCase().replace(' ', '_')
const apart = (x: number, y: number) => { const d = Math.abs(x - y) % 360; return d > 180 ? 360 - d : d }

/** `spans`: where each body stood. Timed charts start and end at the same point. */
export function aspectProblems(text: string, spans: Record<string, Span>): { problems: string[]; unread: string[] } {
  const { claims, unread } = aspectClaims(text)
  const problems = new Set<string>()
  for (const c of claims) {
    const a = spans[key(c.a)], b = spans[key(c.b)]
    if (!a || !b) { unread.push(c.text); continue }
    if (!aspectAllDay(a, b, ASPECTS[c.type].degree, natalOrb(c.type, key(c.a), key(c.b))))
      problems.add(`claims ${c.a} ${c.type} ${c.b}, but they are ${apart(a.start, b.start).toFixed(1)} degrees apart${a.start !== a.end || b.start !== b.end ? ' at the start of the day (no birth time: it must hold all day)' : ''}`)
  }
  return { problems: [...problems], unread }
}

// What a casual reader has to learn to follow the bio (owner 12/29: two at most).
const TERMS: [string, RegExp][] = [
  ...WORDS.map(([t, w]) => [t, new RegExp(`\\b(?:${w})\\b`, 'i')] as [string, RegExp]),
  ['house', /\b(?:\d{1,2}(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) house\b/i],
  ['rising sign', /\b(?:Ascendant|[Rr]ising sign|(?:Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces) rising)\b/],
  ['Midheaven', /\bMidheaven\b/], ['retrograde', /\bretrograde\b/i], ['stellium', /\bstellium\b/i],
  ['North Node', /\bNorth Node\b/], ['rulership', /\b(?:rulership|domicile|exalted|detriment)\b/i],
]
export const astroTerms = (text: string): string[] => TERMS.filter(([, re]) => re.test(text)).map(([t]) => t)

/** The first paragraph is the lead at the top of the page; people arrive looking for the chart. */
export const leadNamesChart = (text: string): boolean =>
  new RegExp(`\\b(?:${BODY}|Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\\b`).test(text.trim().split(/\n\s*\n/)[0])

export interface FactsFile { facts?: { fact?: string; source_url?: string; checked?: string }[]; wikipedia?: string; licensed_file?: string }
export function factsProblems(f: FactsFile | null): string[] {
  if (!f) return ['has no facts file (sources)']
  const out: string[] = []
  if (!f.facts?.length) out.push('facts file lists no facts')
  for (const x of f.facts ?? []) if (!x.fact || !/^https?:\/\/\S+$/.test(x.source_url ?? '') || !x.checked) out.push(`fact without a source link or a checked date: "${(x.fact ?? '').slice(0, 60)}"`)
  if (!f.wikipedia) out.push('facts file has no Wikipedia check')
  if (!f.licensed_file) out.push('facts file has no licensed file check')
  return out
}
