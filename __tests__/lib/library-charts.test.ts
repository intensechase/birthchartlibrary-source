// Charts without a written profile (owner 12/30/2026) stay out of Google and are built on request.
import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { searchKey } from '@/lib/library-charts'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
const PAGE = 'pages/celebrity-birth-charts/chart/[slug].tsx'
const files = (dir: string): string[] => readdirSync(join(process.cwd(), dir)).flatMap(f => {
  const p = `${dir}/${f}`
  return statSync(join(process.cwd(), p)).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []
})

describe('library charts', () => {
  const page = read(PAGE)
  it('always says noindex, in the page and in the header, with no condition', () => {
    expect(page).toContain('        <meta name="robots" content="noindex,follow" />')
    expect(page).toContain("res.setHeader('X-Robots-Tag', 'noindex, follow')")
    expect(page.indexOf('X-Robots-Tag')).toBeLessThan(page.indexOf('visitorMayOpen(getClientIp'))
  })
  it('the page is light: card texts come later, and only for a person in an open batch', () => {
    expect(page).toContain('await libraryView(p)')
    expect(page).not.toContain('buildLibraryView')
    const api = read('pages/api/card-texts/library/[slug].ts')
    expect(api.indexOf('await getLibraryPerson(slug)')).toBeGreaterThan(0)
    expect(api.indexOf('await getLibraryPerson(slug)')).toBeLessThan(api.indexOf('await libraryView(p)'))
  })
  it('no server code reaches the browser (12/30: the page arrived whole, then broke in every real browser)', () => {
    const SERVER = /import \{([^}]*)\} from '@\/lib\/(?:library-charts|library-view|library-limits|db|rate-limit|request|tally|daily-names|ssr)'\n/g
    for (const f of [PAGE, 'pages/method.tsx', 'pages/celebrity-birth-charts/index.tsx', 'pages/admin/stats.tsx', 'pages/admin/index.tsx', 'pages/admin/birth-times.tsx', 'pages/index.tsx', 'pages/about.tsx']) {
      const src = read(f).replace(/\r\n/g, '\n').replace(/^\s*\/\/.*$/gm, '')
      const names = [...src.matchAll(SERVER)].flatMap(m => m[1].split(',').map(n => n.trim()).filter(n => !n.startsWith('type ')))
      expect(names.length).toBeGreaterThan(0)
      // Next removes these two functions, and what only they use, from the browser's copy. Nothing else may use a server import.
      const browser = src.replace(/^import .*\n/gm, '').replace(/export const get(?:ServerSide|Static)Props[\s\S]*?\n(?:\}|\}\))\n/, '')
      expect(browser).not.toMatch(/get(ServerSide|Static)Props/)
      expect(names.filter(n => new RegExp(`(?<![.\\w])${n}\\b`).test(browser)).map(n => `${f}: ${n}`)).toEqual([])
    }
  })
  it('is built on request, never saved to disk', () => {
    expect(page).toContain('getServerSideProps')
    expect(page).not.toMatch(/getStaticProps|revalidate/)
  })
  it('only shows people in an open batch', () => {
    expect(read('lib/library-charts.ts')).toContain('batch <= (SELECT open_batch FROM library_settings)')
  })
  it('is not in any sitemap, and nothing else builds links to it', () => {
    const users = [...files('pages'), ...files('components'), ...files('lib')]
      .filter(f => f !== PAGE && f !== 'lib/library-charts.ts' && f !== 'lib/library-view.ts')
      .filter(f => /library-charts|library_charts|celebrity-birth-charts\/chart\//.test(read(f)))
      .filter(f => f !== 'components/redesign/CelebPage.tsx')
    // Our own search is the one door in: two of these answer it, and every link comes from them.
    // The others: one chart's card texts, and whether a batch is open, and the count of them on /method, the home page, the library page, the birthday pages (their button), and the two admin pages. Celebrity twins offers the people in library_matches (owner 12/30). lib/daily-names.ts puts names to the most opened, for the owner only.
    expect(users.sort()).toEqual(['lib/daily-names.ts', 'pages/about.tsx', 'pages/admin/index.tsx', 'pages/admin/stats.tsx', 'pages/api/card-texts/library/[slug].ts', 'pages/api/celebrity-lookup.ts', 'pages/api/celebrity-match.ts', 'pages/api/search/birthday.ts', 'pages/api/search/box.ts', 'pages/api/search/celebrities.ts', 'pages/api/synastry.ts', 'pages/api/written-profiles.ts', 'pages/born-on/[date].tsx', 'pages/born-today.tsx', 'pages/celebrity-birth-charts/category/[category].tsx', 'pages/celebrity-birth-charts/index.tsx', 'pages/index.tsx', 'pages/method.tsx', 'pages/synastry/[hash].tsx'])
  })
  it('search asks only for people in an open batch, a few at a time', () => {
    const lib = read('lib/library-charts.ts')
    const selects = lib.match(/FROM library_charts WHERE [^\n]*/g) ?? []
    expect(selects).toHaveLength(9)
    for (const s of selects) expect(s).toContain('${OPEN}')
    expect(lib.match(/LIMIT \$\d/g)).toHaveLength(6)
    // The birthday pages: ten at a time, 50 at most for one decade.
    expect(read('pages/api/search/birthday.ts')).toMatch(/const LIMIT = 10[\s\S]*const MAX_SKIP = 40 [\s\S]*skip <= MAX_SKIP/)
  })
  it('the boxes: open batches only, ten at a time and 50 at most, inside the search limits, each with its credit', () => {
    const lib = read('lib/library-charts.ts'), api = read('pages/api/search/box.ts')
    expect(lib).toContain('const BOX_FROM = `FROM library_boxes b JOIN library_charts c ON c.adb_id = b.adb_id WHERE c.${OPEN}`')
    expect(lib.match(/library_boxes/g)).toHaveLength(1) // so nothing reads the boxes without that rule
    expect(api).toMatch(/const LIMIT = 10[\s\S]*const MAX_SKIP = 40[\s\S]*skip <= MAX_SKIP/)
    expect(api.indexOf('await visitorMaySearch(ip)')).toBeGreaterThan(0)
    expect(api.indexOf('await visitorMaySearch(ip)')).toBeLessThan(api.indexOf('await Promise.all([libraryBoxPage('))
    expect(read('components/redesign/BoxList.tsx')).toContain('<AdbCredit url={h.adb}')
  })
  it('the new box pages stay out of Google, and no category page names a library person', () => {
    const page = read('pages/celebrity-birth-charts/category/[category].tsx')
    expect(page).toContain('{fresh ? <meta name="robots" content="noindex,follow" /> : null}')
    expect(page).toMatch(/import \{ libraryBoxCounts \} from '@\/lib\/library-charts'/)
  })
  it('every chart says how to have it corrected or removed', () => {
    expect(read('components/redesign/CelebPage.tsx')).toMatch(/chartOnly \? <p className="note">[^\n]*correct or remove this chart[^\n]*librarian@birthchartlibrary\.com<\/a>/)
  })
  it('the compare calculator finds them, under the same limits, with their credit', () => {
    expect(read('pages/calculators/synastry.tsx')).toContain('library=1')
    expect(read('pages/calculators/synastry.tsx')).toContain('href={c.adb!}')
    expect(read('pages/api/celebrity-lookup.ts')).toMatch(/visitorMayOpen[\s\S]*getLibraryPerson\(slug\)[\s\S]*siteMayOpen/)
    expect(read('pages/api/synastry.ts')).toContain('calculateBirthChart(p.jd_ut')
  })
  it('every chart and every search result carries its Astro-Databank link (the license asks for it)', () => {
    const lib = read('lib/library-charts.ts')
    expect(lib).toContain('adb: r.link')
    expect(read('components/redesign/SiteHeader.tsx')).toContain('href={h.adb!}')
    expect(read('components/redesign/HomePage.tsx')).toContain('<AdbCredit url={h.adb}')
    expect(lib).toContain('adb_url: p.link, adb_collector: p.collector')
    expect(read('migrations/0027_library_charts.sql')).toMatch(/link +TEXT +NOT NULL/)
  })
  it('are counted apart from written profiles', () => {
    expect(read('components/redesign/CelebPage.tsx')).toContain("countEvent(chartOnly ? 'library_view' : 'chart_view', baseCeleb.slug)")
    expect(read('pages/api/tally.ts')).toContain("tally('chart_view', 'library_view')")
  })
  it('names compare without accents or punctuation', () => {
    expect(['Björk', "Sinéad O'Connor", 'Jean-Claude  Van Damme', 'F. Scott Fitzgerald', 'Łukasz Søren'].map(searchKey))
      .toEqual(['bjork', 'sinead oconnor', 'jean claude van damme', 'f scott fitzgerald', 'lukasz soren'])
    expect(searchKey('100%_')).toBe('100')
  })
})
