// Search title + description for a celebrity profile (2026-12-06, owner: "best for
// Google or people to click"). What searchers type (Bing Jun-Dec + GSC Mar-Dec 2026):
// "<name> birth chart" leads by far, then "zodiac sign" (many impressions, almost no
// clicks: no title said it), then "natal chart". So: name + "Birth Chart" first, the
// signs right after (they answer "what sign is X" in the result itself), and
// "Zodiac Sign" added only when the whole title still fits Google's ~60 characters.
import { bioDescription } from '@/lib/bio-description'

export const TITLE_MAX = 60
const DESC_MAX = 200

export interface ProfileMetaInput {
  name: string
  sunSign: string | null
  moonSign: string | null
  /** Only a Rising sign from a real birth time. */
  risingSign: string | null
  birthDate: string | null
  birthCity: string | null
  /** Finished bio text (null for pages without one). */
  bio: string | null
  hasBirthTime: boolean
}

function signList(m: ProfileMetaInput): string[] {
  return ([[m.sunSign, 'Sun'], [m.moonSign, 'Moon'], [m.risingSign, 'Rising']] as const)
    .filter(([s]) => s)
    .map(([s, label]) => `${s} ${label}`)
}

const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`)

function longDate(iso: string | null): string | null {
  const m = iso && /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return null
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(m[2]) - 1]
  return `${month} ${Number(m[3])}, ${m[1]}`
}

export function profileTitle(m: ProfileMetaInput): string {
  const signs = signList(m).join(', ')
  if (signs) {
    const candidates = [
      `${m.name} Zodiac Sign & Birth Chart: ${signs}`,
      `${m.name} Birth Chart: ${signs}`,
    ]
    return candidates.find(t => t.length <= TITLE_MAX) ?? candidates[candidates.length - 1]
  }
  // No sign can be named (no birth time and the Sun changed sign that day): the
  // birth date is the next most useful fact.
  const date = longDate(m.birthDate)
  return date ? `${m.name} Birth Chart: Born ${date}` : `${m.name} Birth Chart`
}

export function profileDescription(m: ProfileMetaInput): string {
  const signs = signList(m)
  const lead = signs.length
    ? `${possessive(m.name)} birth chart: ${signs.join(', ').replace(' Rising', ' rising')}${m.hasBirthTime && m.risingSign ? ', from a recorded birth time' : ''}.`
    : `${possessive(m.name)} birth chart${m.birthDate ? `, born ${longDate(m.birthDate)}` : ''}${m.birthCity ? ` in ${m.birthCity}` : ''}.`
  const hook = bioDescription(m.bio, DESC_MAX - lead.length - 1)
  if (hook) return `${lead} ${hook}`
  return `${lead} Every planet, house and aspect, with what each one means.`
}
