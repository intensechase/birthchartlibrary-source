// Celebrity twins (owner 12/30/2026): written profiles and library charts in one list. Pure, so it can be tested without a database.
export interface MatchPerson {
  name: string; slug: string; sun: string; big: number; shares: string[]
  profile?: true // has a written profile
  job?: string; born?: string; place?: string; rating?: string; photo?: true; adb?: string | null
}

export const MATCH_PAGE = 10
/** The most anyone can page through for one set of signs. The license lets us show people, not hand out the list. */
export const MATCH_MAX = 50

/** The address of one set of results. The page reads the signs back from it. */
export const matchPath = (s: { sun: string; moon: string; rising?: string | null }) =>
  `/celebrity-match?sun=${s.sun.toLowerCase()}&moon=${s.moon.toLowerCase()}${s.rising ? `&rising=${s.rising.toLowerCase()}` : ''}`

const adbKey = (url?: string | null) => { if (!url) return ''; try { return decodeURIComponent(url).replace(/^.*astro-databank\//, '') } catch { return url } }

/** Most signs shared first. Inside each group the written profiles come first, then the best known. Both lists arrive in their own best order. */
export function mergeMatches(written: MatchPerson[], library: MatchPerson[], groups: number[]): MatchPerson[] {
  const have = new Set(written.map(p => adbKey(p.adb)).filter(Boolean))
  const slugs = new Set(written.map(p => p.slug))
  const rest = library.filter(p => !slugs.has(p.slug) && !have.has(adbKey(p.adb)))
  return groups.flatMap(n => [...written.filter(p => p.big === n), ...rest.filter(p => p.big === n)]).slice(0, MATCH_MAX)
}
