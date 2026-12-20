// Gap report for the chart page's written lines (plan docs/notes/PLAN-chart-page-lines.md, 12/16).
// For each chart: every line key the page asks for (both house systems), grouped by set, and whether a
// sentence is written for that voice. Read only. Needs the DB tunnel (5433).
//
//   npx tsx --env-file=.env.local scripts/site-check/chart-text-gaps.ts --charts <file.json>
//   npx tsx --env-file=.env.local scripts/site-check/chart-text-gaps.ts --slug lucille-ball,charlie-sheen
//   add --all to list written keys too, --json for machine output.
//
// --charts file (keep it PRIVATE: birth details never go in the repo), e.g. _private/bcl-drafts/practice-charts.json:
//   [{ "label": "owner", "date": "YYYY-MM-DD", "time": "HH:MM", "lat": 0, "lng": 0, "city": "..." }]   ("you" voice)
// Drafts: in this script the drafts file counts as written only with BCL_LINE_DRAFTS=<path to lines.json>.
import { buildChart } from '../../lib/swisseph/buildChart'
import { buildCelebView } from '../../lib/redesign/celeb-view'
import { chartLines, loadLineBodies } from '../../lib/redesign/lines'
import { query } from '../../lib/db'
import fs from 'fs'

const SETS: [RegExp, string][] = [
  [/^line\.ruler\./, 'E house links'], [/^line\.share\./, 'F element/mode shares'], [/^line\.strong\./, 'G best signs'],
  [/^line\.weak\./, 'W weakest signs'], [/^line\.angle\./, 'H on an angle'], [/^line\.phase\./, 'P Moon phase'],
  [/^line\.retro\./, 'R retrograde'], [/^line\.kite\./, 'K kite tip notes'], [/^line\.explain\./, 'X card explainers'], [/^line\.best\./, 'B best-signs lines'],
]
const setOf = (k: string) => SETS.find(([re]) => re.test(k))?.[1] ?? 'other'
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined }

;(async () => {
  const { map, source } = await loadLineBodies()
  const all = process.argv.includes('--all'), asJson = process.argv.includes('--json')
  const report: Record<string, { voice: 'you' | 'they'; keys: Record<string, boolean> }> = {}

  const chartsFile = arg('--charts')
  if (chartsFile) {
    const list = JSON.parse(fs.readFileSync(chartsFile, 'utf8')) as { label: string; date: string; time: string | null; lat: number; lng: number; city?: string }[]
    for (const c of list) {
      const { chartData } = await buildChart(c.date, c.time ?? '12:00', c.lat, c.lng)
      // The reader's own chart: same builder the page uses, with a line set we can read back.
      const lines = await chartLines({ you: true, name: 'You' })
      await buildCelebView({ name: 'You', slug: 'your-chart', birthDate: c.date, birthTime: c.time, birthCity: c.city ?? '', birthName: null,
        chart: chartData as never, tierSource: null, frontPageSkip: true, you: true, lat: c.lat, lng: c.lng, lines })
      report[c.label] = { voice: 'you', keys: Object.fromEntries([...lines.asked].sort().map(k => [k, !!(map.get(k)?.you || map.get(k)?.youNote)])) }
    }
  }
  // --random N: N made-up "you" charts (seeded, so runs compare), to see what a random reader's page gets.
  const randomN = Number(arg('--random') ?? 0)
  if (randomN) {
    let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
    const PLACES: [number, number][] = [[40.71, -74.0], [34.05, -118.24], [41.88, -87.63], [51.51, -0.13], [43.62, -116.2], [21.31, -157.86], [-33.87, 151.21], [19.43, -99.13], [48.86, 2.35], [35.68, 139.69], [55.75, 37.62], [-23.55, -46.63]]
    for (let i = 0; i < randomN; i++) {
      const day = new Date(Date.UTC(1940, 0, 1) + Math.floor(rnd() * 70 * 365.25) * 86400000).toISOString().slice(0, 10)
      const time = `${String(Math.floor(rnd() * 24)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`
      const [lat, lng] = PLACES[Math.floor(rnd() * PLACES.length)]
      const { chartData } = await buildChart(day, time, lat, lng)
      const lines = await chartLines({ you: true, name: 'You' })
      await buildCelebView({ name: 'You', slug: 'your-chart', birthDate: day, birthTime: time, birthCity: '', birthName: null,
        chart: chartData as never, tierSource: null, frontPageSkip: true, you: true, lat, lng, lines })
      report[`random ${i + 1} (${day})`] = { voice: 'you', keys: Object.fromEntries([...lines.asked].sort().map(k => [k, !!(map.get(k)?.you || map.get(k)?.youNote)])) }
    }
  }
  // --summary: one table over every chart above (how often each set is needed, how much is written).
  const summary = process.argv.includes('--summary')
  const slugs = arg('--slug')?.split(',').filter(Boolean) ?? []
  for (const slug of slugs) {
    const [p] = await query<{ name: string; birth_date: string; birth_time: string | null; birth_city: string; birth_name: string | null; birth_lat: string | null; birth_lng: string | null; chart_data: unknown }>(
      'SELECT name, birth_date, birth_time, birth_city, birth_name, birth_lat, birth_lng, chart_data FROM celebrities WHERE slug = $1', [slug])
    if (!p) { console.error('no such slug', slug); continue }
    const lines = await chartLines({ you: false, name: p.name })
    await buildCelebView({ name: p.name, slug, birthDate: String(p.birth_date), birthTime: p.birth_time, birthCity: p.birth_city, birthName: p.birth_name,
      chart: (typeof p.chart_data === 'string' ? JSON.parse(p.chart_data) : p.chart_data) as never, tierSource: null, frontPageSkip: true,
      lat: p.birth_lat == null ? null : Number(p.birth_lat), lng: p.birth_lng == null ? null : Number(p.birth_lng), lines })
    report[slug] = { voice: 'they', keys: Object.fromEntries([...lines.asked].sort().map(k => [k, !!(map.get(k)?.they || map.get(k)?.theyNote)])) }
  }
  if (!chartsFile && !slugs.length && !randomN) { console.error('give --charts <file> and/or --slug a,b'); process.exit(1) }

  if (summary) {
    const charts = Object.values(report), n = charts.length
    const bySet = new Map<string, { asked: number; written: number; keys: Map<string, number>; missing: Map<string, number> }>()
    let full = 0
    for (const r of charts) {
      const ks = Object.entries(r.keys); if (ks.every(([, w]) => w)) full++
      for (const [k, w] of ks) {
        const st = setOf(k); if (!bySet.has(st)) bySet.set(st, { asked: 0, written: 0, keys: new Map(), missing: new Map() })
        const e = bySet.get(st)!; e.asked++; if (w) e.written++
        e.keys.set(k, (e.keys.get(k) ?? 0) + 1); if (!w) e.missing.set(k, (e.missing.get(k) ?? 0) + 1)
      }
    }
    console.log(`sentences from: ${source} (${map.size} keys). ${n} charts; fully written: ${full}\n`)
    console.log('set                      lines shown  written  distinct keys  keys written')
    for (const [st, e] of [...bySet].sort()) {
      const kw = [...e.keys.keys()].filter(k => !e.missing.has(k)).length
      console.log(`${st.padEnd(25)}${String(e.asked).padStart(11)}${(Math.round(100 * e.written / e.asked) + '%').padStart(9)}${String(e.keys.size).padStart(15)}${String(kw).padStart(14)}`)
    }
    process.exit(0)
  }
  if (asJson) { console.log(JSON.stringify({ source, report }, null, 1)); process.exit(0) }
  console.log(`sentences from: ${source} (${map.size} keys)\n`)
  for (const [label, r] of Object.entries(report)) {
    const keys = Object.entries(r.keys), missing = keys.filter(([, w]) => !w)
    console.log(`== ${label} (${r.voice}): ${keys.length - missing.length} of ${keys.length} written`)
    const bySet = new Map<string, [string, boolean][]>()
    for (const kv of keys) { const s = setOf(kv[0]); if (!bySet.has(s)) bySet.set(s, []); bySet.get(s)!.push(kv) }
    for (const [s, kvs] of [...bySet].sort()) {
      const show = kvs.filter(([, w]) => all || !w)
      console.log(`  ${s}: ${kvs.filter(([, w]) => w).length}/${kvs.length}${show.length ? '' : ' done'}`)
      for (const [k, w] of show) console.log(`    ${w ? '[x]' : '[ ]'} ${k}`)
    }
    console.log('')
  }
  process.exit(0)
})().catch(e => { console.error(e); process.exit(1) })
