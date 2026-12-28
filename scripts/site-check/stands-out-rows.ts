// The rows under "What stands out", as text, for reading a draft lines file on whole charts. Read only. DB tunnel 5433.
//   BCL_LINE_DRAFTS=<lines.json> npx tsx --env-file=.env.local scripts/site-check/stands-out-rows.ts --charts <private file.json>
//   ... --random 60 --seed 1     (run several seeds side by side; about 100 charts a minute at most) made-up charts: how many rows still show a stock sentence, and words two rows of one chart share
import fs from 'fs'
import { buildChart } from '../../lib/swisseph/buildChart'
import { buildCelebView, type CelebView } from '../../lib/redesign/celeb-view'

const STOCK = /^(Two sides that want|The closest connection|A sign where it takes|Right on the|Three .*planets in a triangle)|together: a lot of energy|sets the tone for the whole|one of its best$/
const SMALL = new Set('about after again always before being could every everybody everyone nearly other people person right still thing things think under usually wants where which while without works you\'re you\'d'.split(' '))
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined }
type C = { label: string; date: string; time: string | null; lat: number; lng: number }

;(async () => {
  const build = async (c: C, you: boolean) => {
    const { chartData } = await buildChart(c.date, c.time ?? '12:00', c.lat, c.lng)
    const name = you ? 'You' : 'Jennifer'
    return await buildCelebView({ name, slug: 'your-chart', birthDate: c.date, birthTime: c.time, birthCity: '', birthName: null,
      chart: chartData as never, tierSource: null, frontPageSkip: true, you, lat: c.lat, lng: c.lng }) as CelebView
  }
  const file = arg('--charts')
  if (file) for (const c of JSON.parse(fs.readFileSync(file, 'utf8')) as C[]) for (const you of [true, false]) {
    const v = await build(c, you)
    for (const [sys, rows] of [['Placidus', v.standsOut], ['Whole Sign', v.wholeSign?.standsOut]] as const) {
      if (sys === 'Whole Sign' && JSON.stringify(rows) === JSON.stringify(v.standsOut)) continue
      console.log(`\n## ${c.label}, ${you ? 'you' : 'they'}, ${sys}`); for (const r of rows ?? []) console.log(`- ${r.title}: ${r.note}`)
    }
  }
  const n = Number(arg('--random') ?? 0)
  if (!n) return
  let seed = Number(arg('--seed') ?? 777); const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  let rows = 0; const stock = new Map<string, number>(), clash = new Map<string, number>(), kites: string[] = []
  for (let i = 0; i < n; i++) {
    const date = new Date(Date.UTC(1940, 0, 1) + Math.floor(rnd() * 70 * 365.25) * 86400000).toISOString().slice(0, 10)
    const time = i % 5 ? `${String(Math.floor(rnd() * 24)).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}` : null
    const v = await build({ label: '', date, time, lat: 41.88, lng: -87.63 }, i % 2 === 0)
    const words = new Map<string, string>()
    for (const r of v.standsOut ?? []) {
      rows++
      if (STOCK.test(r.note)) stock.set(`${r.title} | ${r.note}`, (stock.get(`${r.title} | ${r.note}`) ?? 0) + 1)
      if (r.card === 'kite') kites.push(`${r.title}: ${r.note}`)
      for (const w of new Set(r.note.toLowerCase().match(/[a-z']{5,}/g) ?? [])) {
        if (SMALL.has(w) || w === 'jennifer') continue
        const other = words.get(w)
        if (other && other !== r.note) { const k = `${w}: ${other} // ${r.note}`; clash.set(k, (clash.get(k) ?? 0) + 1) } else words.set(w, r.note)
      }
    }
  }
  console.log(`\n${n} charts, ${rows} rows, ${[...stock.values()].reduce((a, b) => a + b, 0)} stock`)
  for (const [k, c] of [...stock].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(c, k)
  console.log('\nsame word in two rows of one chart:'); for (const [k, c] of [...clash].sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log(c, k)
  console.log('\nkites:'); kites.slice(0, 15).forEach(k => console.log(k))
})().then(() => process.exit(0))
