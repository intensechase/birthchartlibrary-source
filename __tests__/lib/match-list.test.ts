// Celebrity twins: written profiles and library charts in one list (owner 12/30/2026).
import { readFileSync } from 'fs'
import { join } from 'path'
import { MATCH_MAX, matchPath, mergeMatches, type MatchPerson } from '@/lib/match-list'

const p = (slug: string, big: number, more: Partial<MatchPerson> = {}): MatchPerson => ({ name: slug, slug, sun: 'Aries', big, shares: [], ...more })
const names = (l: MatchPerson[]) => l.map(x => x.slug)

describe('mergeMatches', () => {
  it('puts all three before two, and written profiles first in each group', () => {
    expect(names(mergeMatches([p('w3', 3), p('w2', 2), p('w1', 1)], [p('l3', 3), p('l2', 2)], [3, 2]))).toEqual(['w3', 'l3', 'w2', 'l2'])
  })
  it('shows a person once when they have a written profile too', () => {
    const adb = 'https://www.astro.com/astro-databank/'
    expect(names(mergeMatches([p('w', 3, { adb: `${adb}Dur%C3%A1n,_A` })], [p('l', 3, { adb: `${adb}Durán,_A` }), p('w', 3)], [3, 2]))).toEqual(['w'])
  })
  it('never lists more than the cap', () => {
    expect(mergeMatches([], Array.from({ length: 200 }, (_, i) => p(`l${i}`, 3)), [3])).toHaveLength(MATCH_MAX)
  })
})

it('a shared link opens on the same signs', () => {
  expect(matchPath({ sun: 'Aries', moon: 'Cancer', rising: 'Pisces' })).toBe('/celebrity-match?sun=aries&moon=cancer&rising=pisces')
  expect(matchPath({ sun: 'Leo', moon: 'Scorpio', rising: '' })).toBe('/celebrity-match?sun=leo&moon=scorpio')
})

describe('who may be offered', () => {
  const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8')
  it('library people come only from library_matches, in an open batch, and not from the blocklist', () => {
    const lib = read('lib/library-charts.ts')
    expect(lib).toContain('const MATCH_FROM = `FROM library_matches x JOIN library_charts c ON c.adb_id = x.adb_id WHERE c.${OPEN}`')
    expect(lib.slice(lib.indexOf('export async function libraryMatches'))).toContain('isFeaturable(r.name)')
  })
  it('nothing else reads library_matches, and every person carries the credit link', () => {
    expect(read('lib/library-charts.ts').match(/(?:FROM|JOIN) library_matches/g)).toHaveLength(1)
    expect(read('pages/celebrity-match.tsx')).toContain('<AdbCredit url={p.adb}')
  })
  it('a person who is never offered gets no similar people on their own page, and search engines never ask', () => {
    const page = read('pages/celebrity-birth-charts/chart/[slug].tsx')
    expect(read('lib/celebrity-twins.ts')).toContain('!await mayBeMatched(p.adb_id)) return null')
    expect(page).toContain('crawler ? null : await similarPeople(p, view)')
  })
  it('ten at a time, and 50 at most for one set of signs', () => {
    expect(read('lib/match-list.ts')).toMatch(/MATCH_PAGE = 10[\s\S]*MATCH_MAX = 50/)
    expect(read('pages/api/celebrity-match.ts')).toContain('skip < MATCH_MAX && skip % MATCH_PAGE === 0')
  })
  it('the search has both visitor limits', () => {
    const api = read('pages/api/celebrity-match.ts')
    expect(api).toContain('`celeb-search:${ip}`')
    expect(api).toMatch(/await findTwins\(\{.*\}, await visitorMaySearch\(ip\)\)/)
  })
})
