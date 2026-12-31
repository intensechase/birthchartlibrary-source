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
  job?: string // what they did, in our words; only in the box lists
  photo?: true // a chart without a written profile that has a photo: libraryPhotoSrc(slug)
  rating?: string // how good the evidence for the birth time is: AA, A, or B
}

/** Where every person's chart lives. Kept here because the page needs it in the browser, and the file that reads the charts is server only. */
export const LIBRARY_PATH = '/celebrity-birth-charts/'

/** The photo of a chart without a written profile. Credits: lib/library-photos.ts, shown on /photo-credits. */
export const libraryPhotoSrc = (slug: string) => `/library-photos/${slug}.jpg`

export const hitHref = (h: SearchHit) => h.href ?? LIBRARY_PATH + h.slug
