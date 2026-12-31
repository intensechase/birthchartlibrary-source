// SERVER ONLY. Celebrity twins, for the Celebrity twins page (pages/api/celebrity-match.ts) and "Similar Big Three" on library charts.
// People whose signs match the reader's. The Big Three come first (how many are
// shared), then Venus, Mars and Mercury when the reader's chart has them. A rising
// sign counts only for people with a birth time. Nothing is stored.
// Library charts join the list too (owner 12/30/2026), ten at a time and never everyone. `results` is written profiles only: it feeds the share picture.
import { query } from '@/lib/db'
import { ADB_URL_SQL, FRONT_PAGE_OK_SQL, QUALITY_BIO_SQL } from '@/lib/celebrities'
import { CELEBRITY_RANK } from '@/lib/celebrity-rank'
import { libraryMatches, mayBeMatched } from '@/lib/library-charts'
import { MATCH_MAX, matchPath, mergeMatches, type MatchPerson } from '@/lib/match-list'
import { SIGN_ORDER } from '@/lib/interpretations/compatibility-helpers'
import type { CelebView } from '@/lib/redesign/celeb-view'
import { libraryPhotoSrc } from '@/lib/search-hit'
import { isFeaturable } from '@/lib/social-blocklist'

export interface TwinSigns { sun: string; moon: string; rising: string | null; venus?: string; mars?: string; mercury?: string }
interface Row {
  name: string; slug: string; sun_sign: string | null; moon_sign: string | null; rising_sign: string | null; birth_time: string | null; adb: string | null
  born: string | null; birth_city: string | null; category: string | null; rating: string | null
  chart_data: { planets?: { planet: string; sign: string }[] } | null
}
const rank = new Map(CELEBRITY_RANK.map((s, i) => [s, i]))
const rankOf = (slug: string) => rank.get(slug) ?? 99999
// "Athlete, Entertainer" and "public-figure" become "Athlete" and "Public figure".
const jobOf = (category: string | null) => { const c = (category ?? '').split(',')[0].replace(/-/g, ' ').trim().toLowerCase(); return c ? c[0].toUpperCase() + c.slice(1) : undefined }

/** `withLibrary` false = written profiles only (past the day's searches). `all` is the list readers page through, never more than MATCH_MAX. */
export async function findTwins(b: TwinSigns, withLibrary: boolean) {
  const rising = b.rising
  const rows = await query<Row>(
    `SELECT name, slug, sun_sign, moon_sign, rising_sign, birth_time, chart_data, ${ADB_URL_SQL},
            to_char(birth_date, 'FMYYYY') AS born, birth_city, category, CASE WHEN birth_time IS NOT NULL THEN metadata->>'rodden_rating' END AS rating
     FROM celebrities
     WHERE (sun_sign = $1 OR moon_sign = $2 OR (rising_sign = $3 AND birth_time IS NOT NULL)) AND ${QUALITY_BIO_SQL} AND ${FRONT_PAGE_OK_SQL}`,
    [b.sun, b.moon, rising],
  )
  // Owner 12/1: nobody on the social blocklist is offered as anyone's twin (page and share card).
  const scored = rows.filter(r => isFeaturable(r.name)).map(r => {
    const big: string[] = [], more: string[] = []
    if (r.sun_sign === b.sun) big.push('Sun')
    if (r.moon_sign === b.moon) big.push('Moon')
    if (rising && r.birth_time && r.rising_sign === rising) big.push('rising')
    const signOf = (id: string) => r.chart_data?.planets?.find(x => x.planet === id)?.sign
    for (const [key, id, label] of [['venus', 'VENUS', 'Venus'], ['mars', 'MARS', 'Mars'], ['mercury', 'MERCURY', 'Mercury']] as const) {
      if (b[key] && signOf(id) === b[key]) more.push(label)
    }
    return { name: r.name, slug: r.slug, sun: r.sun_sign ?? '', moon: r.moon_sign ?? '', rising: r.birth_time ? r.rising_sign : null, big: big.length, shares: [...big, ...more], adb: r.adb, born: r.born, place: r.birth_city, job: jobOf(r.category), rating: r.rating }
  })
  scored.sort((x, y) => y.big - x.big || y.shares.length - x.shares.length || rankOf(x.slug) - rankOf(y.slug))

  // Everyone who shares all three, then two, then one, a page's worth of each.
  const results = [3, 2, 1].flatMap(n => scored.filter(x => x.big === n).slice(0, 12))
    .map(({ name, slug, sun, moon, rising: r, big, shares, adb }) => ({ name, slug, sun, moon, rising: r, big, shares, adb }))


  // If the library can't be read, the written profiles still answer.
  const full = rising ? 3 : 2
  const library = withLibrary ? await libraryMatches({ sun: b.sun, moon: b.moon, rising }, full, MATCH_MAX) : null
  const written: MatchPerson[] = scored.map(x => ({ name: x.name, slug: x.slug, sun: x.sun, big: x.big, shares: x.shares, profile: true, job: x.job, born: x.born ?? undefined, place: x.place ?? undefined, rating: x.adb ? x.rating ?? undefined : undefined, adb: x.adb }))
  const all = mergeMatches(written, library?.people ?? [], library ? [full, full - 1].filter(n => n >= 2) : [3, 2, 1])
  // total = how many share them all; checked = library charts looked at. Null when only the written profiles were.
  return { results, all, total: library ? written.filter(p => p.big === full).length + library.total : null, checked: library?.checked ?? null }
}

// "Similar Big Three" on a library chart's own page, in the shape CelebPage shows.
export interface SimilarPeople {
  people: { name: string; slug: string; image_url: null; matchLabel: string; adb?: string | null; face?: { src?: string; sign: string } }[]
  link: { href: string; total?: number }
}
const signsOf = (view: CelebView) => {
  const sign = (id: string) => view.bodies.find(b => b.id === id)?.sign ?? ''
  return { sun: sign('SUN'), moon: sign('MOON'), rising: view.asc == null ? null : SIGN_ORDER[Math.floor(view.asc / 30) % 12] }
}

// Three people who share the most signs. Nobody is compared with someone we never offer as a match (a killer, say).
export async function similarPeople(p: { adb_id: string; slug: string }, view: CelebView): Promise<SimilarPeople | null> {
  const signs = signsOf(view)
  if (!signs.sun || !signs.moon || !await mayBeMatched(p.adb_id)) return null
  const { all, total } = await findTwins(signs, true)
  const people = all.filter(x => x.slug !== p.slug).slice(0, 3).map(x => {
    const big = x.shares.filter(s => s === 'Sun' || s === 'Moon' || s === 'rising')
    return { name: x.name, slug: x.slug, image_url: null, adb: x.adb, matchLabel: big.length > 2 ? 'Sun, Moon, and rising' : big.join(' and '),
      ...(x.profile ? {} : { face: { sign: x.sun, ...(x.photo ? { src: libraryPhotoSrc(x.slug) } : {}) } }) }
  })
  const others = (total ?? 1) - 1 // without this person
  return people.length ? { people, link: { href: matchPath(signs), ...(signs.rising && others > 3 && others < MATCH_MAX /* the list stops there, so "See all" stays true */ ? { total: others } : {}) } } : null
}
