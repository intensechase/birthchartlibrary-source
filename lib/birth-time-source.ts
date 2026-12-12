// Where a celebrity's birth time came from, for display on their page. Ratings are
// Rodden ratings stored from Astro-Databank in metadata.rodden_rating. Wording follows
// Astro-Databank's own definitions: https://www.astro.com/astro-databank/Help:RR
// X and XX are left out because they describe data with no usable time or date.
export const VERIFIED_RATINGS = ['AA', 'A', 'B'] as const
export type VerifiedRating = typeof VERIFIED_RATINGS[number]

export const RATING_MEANINGS: Record<string, string> = {
  AA: 'recorded by the family or state, such as a birth certificate',
  A: 'quoted by the person, family or an associate, from memory',
  B: 'from a biography',
  C: 'original source unknown, adjusted by an astrologer, or in doubt',
  DD: 'conflicting or unverified reports',
}

// Short reading of each rating, shown next to the letter.
export const RATING_SHORT: Record<string, string> = {
  AA: 'birth record',
  A: 'from memory',
  B: 'from a biography',
  C: 'use with caution',
  DD: 'unconfirmed reports',
}

// The same, as a sentence for the birth time card.
export const RATING_SENTENCE: Record<string, string> = {
  AA: 'It comes from a birth record kept by the family or the state, such as a birth certificate.',
  A: 'It was given from memory by the person, their family or someone who knew them.',
  B: 'It comes from a biography or autobiography.',
  C: 'Its original source is unknown, an astrologer adjusted it, or there is a reason to doubt it. Treat the rising sign and the houses as a maybe.',
  DD: 'The reports conflict or can’t be confirmed. Treat the rising sign and the houses as a maybe.',
}

const ADB_PREFIX = 'https://www.astro.com/astro-databank/'

export interface BirthTimeSource {
  // Null rating means a time is on record but its source hasn't been verified.
  rating: string | null
  meaning: string | null
  url: string | null
  // Who collected the data, from the licensed file.
  collector?: string | null
}

function parseMetadata(metadata: unknown): Record<string, unknown> {
  let value = metadata
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return {}
    }
  }
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

// Null when there is no birth time: the page already says so, and a rating has
// nothing to describe.
export function getBirthTimeSource(birthTime: string | null | undefined, metadata: unknown): BirthTimeSource | null {
  if (!birthTime) return null
  const meta = parseMetadata(metadata)
  const rating = typeof meta.rodden_rating === 'string' ? meta.rodden_rating.trim().toUpperCase() : ''
  const url = typeof meta.adb_url === 'string' && meta.adb_url.startsWith(ADB_PREFIX) ? meta.adb_url : null
  const meaning = RATING_MEANINGS[rating]
  if (!meaning) return { rating: null, meaning: null, url: null }
  const collector = url && typeof meta.adb_collector === 'string' ? meta.adb_collector : null
  return { rating, meaning, url, ...(collector ? { collector } : {}) }
}
