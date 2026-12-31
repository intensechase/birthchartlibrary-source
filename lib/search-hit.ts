// One person in a search list. `href`, `born` and `place` are set only for a chart without a written profile, and are filled in by the search itself.
export interface SearchHit {
  name: string
  slug: string
  sun_sign: string | null
  moon_sign: string | null
  adb?: string | null
  href?: string
  born?: string // YYYY-MM-DD
  place?: string
}

export const hitHref = (h: SearchHit) => h.href ?? `/celebrity-birth-charts/${h.slug}`
