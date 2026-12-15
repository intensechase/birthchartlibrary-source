/**
 * Puts licensed Astro-Databank records onto our people (trial, 2026-11-24).
 *
 *   npx tsx scripts/adb-apply.ts <match.csv> slug slug ...      # report only
 *   npx tsx scripts/adb-apply.ts <match.csv> slug ... --load    # also writes the TEST database (port 5499)
 *
 * Our rows are read from the live database, read only. The records come from adb_records
 * in the test database. The old values go in before_license, a backup: some were copied from
 * Astro-Databank, so it is not a list of times that are ours to keep if the license ends. Birth dates change only for OWNER_DATE. Output is private: never commit it.
 */
import { readFileSync, writeFileSync } from 'fs'
import pg from 'pg'
import { calculateBirthChart } from '../lib/swisseph/calculate'

const TEST = 'postgres://postgres:postgres@127.0.0.1:5499/postgres'
const LIVE = readFileSync('C:/Projects/birthchartlibrary.com/.env.local', 'utf8').match(/^DATABASE_URL=(.+)$/m)![1].trim().replace(/^["']|["']$/g, '').replace('localhost:5433', '127.0.0.1:5434')
const args = process.argv.slice(2).filter(a => a !== '--load'), LOAD = process.argv.includes('--load')
const [matchFile, ...slugs] = args
const OUT = 'C:/Projects/_private/adb/reports/apply-report.md'

function csv(t: string): Record<string, string>[] {
  const rows: string[][] = [[]]; let f = '', q = false
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { rows[rows.length - 1].push(f); f = '' }
    else if (c === '\n') { rows[rows.length - 1].push(f.replace(/\r$/, '')); f = ''; rows.push([]) }
    else f += c
  }
  const [h, ...r] = rows.filter(x => x.length > 1)
  return r.map(x => Object.fromEntries(h.map((k, i) => [k.replace(/^\uFEFF/, ''), x[i]])))
}
const km = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)) }
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

// Birth town (docs/guide/2-facts.md, owner 11/24): the file's town wins when rated AA, A or B and
// really a different town. A different country or state, over 100 km, or any other rating goes to
// the owner, and then nothing from the record is applied: their coordinates under our town name
// would be a chart for one place labeled with another.
// Owner decisions per person, keyed by slug. They hold licensed Astro-Databank details (towns, a
// birth date), so they live in a private file, never in the repo or the public source copy.
const OV = JSON.parse(readFileSync(process.env.ADB_OVERRIDES || 'C:/Projects/_private/adb/apply-overrides.json', 'utf8'))
const OWNER_TOWN = new Set<string>(OV.OWNER_TOWN)     // file's town approved, owner 11/24
const OWNER_DATE = new Set<string>(OV.OWNER_DATE)     // the file's birth date, owner 11/24
const WRONG_PERSON = new Set<string>(OV.WRONG_PERSON) // same name, someone else
const TOWN_STYLE: Record<string, string> = OV.TOWN_STYLE // the file's towns in our naming style
const HOLD = new Set<string>(OV.HOLD)                 // no licensed time applied (placeholder times)
const KEEP_TOWN = new Set(['arnold-schwarzenegger'])   // ours kept (Thal), owner 11/24
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const townKey = (s: string) => plain(s).replace(/\(.*?\)/g, ' ').split(/[,/]/)[0].replace(/\bsainte?\b/g, 'st').replace(/arrondissement|\d+e?\b/g, ' ').replace(/[^a-z]+/g, ' ').trim()
const US = 'alabama,alaska,arizona,arkansas,california,colorado,connecticut,delaware,florida,georgia,hawaii,idaho,illinois,indiana,iowa,kansas,kentucky,louisiana,maine,maryland,massachusetts,michigan,minnesota,mississippi,missouri,montana,nebraska,nevada,new hampshire,new jersey,new mexico,new york,north carolina,north dakota,ohio,oklahoma,oregon,pennsylvania,rhode island,south carolina,south dakota,tennessee,texas,utah,vermont,virginia,washington,west virginia,wisconsin,wyoming'.split(',')
// Districts of one city, and renamed cities, are not "really a different town".
const PART_OF: Record<string, string> = Object.fromEntries(([
  ['london', 'paddington,enfield,hammersmith,putney,rotherhithe,hampstead,westminster,streatham'],
  ['new york', 'new york city,manhattan,brooklyn,queens,bronx,the bronx,staten island'],
  ['los angeles', 'tarzana,canoga park,harbor city,brentwood,sherman oaks,hollywood,encino,van nuys'],
  ['mumbai', 'bombay'],
] as const).flatMap(([city, parts]) => parts.split(',').map(x => [x, city])))
const cityOf = (k: string) => PART_OF[k] ?? k
const regionsOf = (parts: string[]) => {
  const out = new Set<string>()
  for (const raw of parts) {
    const s = plain(raw).replace(/\((can|us|usa|rus)\)/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim()
    if (!s) continue
    out.add(s === 'united states' || s === 'us' || s === 'u s a' ? 'usa' : s === 'russian federation' ? 'russia' : s === 'west germany' || s === 'east germany' ? 'germany' : s.replace(/ /g, '') === 'dc' ? 'district of columbia' : s)
    if (['england', 'scotland', 'wales', 'northern ireland', 'uk', 'great britain'].includes(s)) out.add('united kingdom')
    if (/\(can\)/.test(plain(raw))) out.add('canada')
  }
  return out
}
// 'same' | 'their town' | a reason it goes to the owner
function townRule(slug: string, ours: string | null, place: string, country: string, kmApart: number, rating: string): string {
  if (OWNER_TOWN.has(slug)) return 'their town'
  if (KEEP_TOWN.has(slug)) return 'same'
  const a = townKey(ours ?? ''), b = townKey(place)
  const o = regionsOf((ours ?? '').split(',').slice(1)), f = regionsOf([country])
  const usO = [...o].filter(x => US.includes(x)), usF = [...f].filter(x => US.includes(x))
  const region = !o.size ? 'unknown' : [...o].some(x => f.has(x)) || (usF.length > 0 && o.has('usa') && !usO.length) || (f.has('usa') && usO.length > 0) ? 'same' : 'different'
  if (kmApart > 100) return `${kmApart.toFixed(0)} km apart`
  if (region === 'different') return 'different state or country, or written differently'
  if (a && b && (a === b || cityOf(a) === cityOf(b) || a.includes(b) || b.includes(a))) return 'same'
  if (kmApart < 5) return 'same'
  if (!['AA', 'A', 'B'].includes(rating)) return `different town, rated ${rating}`
  if (region === 'unknown') return 'different town, our region not written'
  return 'their town'
}
const ord = (n: number) => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th')

async function main() {
  const live = new pg.Client({ connectionString: LIVE }), test = new pg.Client({ connectionString: TEST })
  await live.connect(); await test.connect()
  await live.query('set default_transaction_read_only=on')
  pg.types.setTypeParser(1082, v => v)
  const match = new Map(csv(readFileSync(matchFile, 'utf8')).map(r => [r.slug, r]))
  if (LOAD) for (const x of ['adb_id bigint', 'before_license jsonb']) await test.query(`ALTER TABLE celebrities ADD COLUMN IF NOT EXISTS ${x}`)
  const cols = (await test.query("select column_name from information_schema.columns where table_name='celebrities'")).rows.map(r => r.column_name as string)
  const md: string[] = ['# Licensed data on our people, before and after', '', 'PRIVATE: licensed data. Never commit or publish.', '']
  for (const slug of slugs) {
    const c = (await live.query('select *, birth_date::text as bd from celebrities where slug=$1', [slug])).rows[0]
    const m = match.get(slug)
    const a = m?.link && !WRONG_PERSON.has(slug) && !HOLD.has(slug) ? (await test.query('select * from adb_records where link=$1', [m.link])).rows[0] : null
    if (!c || !a) { md.push(`## ${slug}: no ${c ? 'record' : 'row'}`, ''); continue }
    const date = a.birth_date.replace(/\//g, '-')
    const old = c.chart_data, oldTimed = !!c.birth_time
    const chart = await calculateBirthChart(Number(a.jd_ut), Number(a.lat), Number(a.lng))
    const notes: string[] = []
    const dateOk = date === c.bd || OWNER_DATE.has(slug)
    if (date !== c.bd && OWNER_DATE.has(slug)) notes.push(`BIRTH DATE from the file, owner approved: ours ${c.bd} -> ${date}`)
    if (!dateOk) notes.push(`BIRTH DATE DIFFERS (ours ${c.bd}, theirs ${date}): not applied, owner decides`)
    const good = ['AA', 'A', 'B'].includes(a.rating), keepGrade = ['C', 'DD'].includes(a.rating) && oldTimed
    let applies = dateOk && a.timed && (good || keepGrade)
    if (!applies && dateOk) notes.push('no usable time in the file: our page stays as it is')
    const usable = applies
    const far = km(Number(c.birth_lat), Number(c.birth_lng), Number(a.lat), Number(a.lng))
    const town = townRule(slug, c.birth_city, a.place ?? '', a.country ?? '', far, a.rating)
    const held = town !== 'same' && town !== 'their town'
    if (town === 'their town') notes.push(`TOWN from the file: "${c.birth_city}" -> "${a.place}, ${a.country}" (${far.toFixed(0)} km); ours: ${TOWN_STYLE[slug] ?? 'NO STYLE NAME YET'}`)
    if (held) applies = false
    if (held && usable) notes.push(`TOWN HELD for the owner, nothing applied: ${town}`)
    const P = (cd: any, id: string) => cd?.planets?.find((p: any) => p.planet === id)
    const changes: string[] = []
    for (const p of chart.planets) {
      if (p.planet === 'LILITH') continue
      const o = P(old, p.planet as string); if (!o) continue
      const bits = [o.sign !== p.sign ? `${o.sign} to ${p.sign}` : '', oldTimed && o.house !== p.house ? `${ord(o.house)} to ${ord(p.house)} house` : ''].filter(Boolean)
      if (bits.length) changes.push(`${p.planet} ${bits.join(', ')}`)
    }
    if (oldTimed && old.ascendantSign !== chart.ascendantSign) changes.unshift(`RISING ${old.ascendantSign} to ${chart.ascendantSign}`)
    const bio: string[] = []
    const texts = ['bio_extended', 'bio', 'description'].map(k => String(c[k] ?? '')).concat(JSON.stringify(c.metadata?.faqs ?? ''))
    const moonMoved = !P(old, 'MOON') || gap(P(old, 'MOON').longitude, P(chart, 'MOON').longitude) > 0.5
    for (const s of new Set(texts.flatMap(x => x.split(/(?<=[.!?]["”]?)\s+/)))) {
      if (!applies) break
      const house = /\b(rising|Ascendant|Midheaven|houses?|angular|angles?)\b/i.test(s)
      const time = !oldTimed && /birth ?(time|hour)|hour of|time of (her|his|their) birth|no time|exact hour|undated|untimed|unknown/i.test(s)
      const moon = moonMoved && /\bMoon\b/.test(s)
      if (time || (house && (!oldTimed || changes.length)) || moon) bio.push(s)
    }
    const t = (x: string | null) => x ? x.slice(0, 5) : 'none'
    md.push(`## ${c.name} (${slug})`, `- Time: ${t(c.birth_time)}${c.metadata?.rodden_rating ? ' ' + c.metadata.rodden_rating : ''} -> ${applies ? `${t(a.birth_time)} ${a.rating}` : 'unchanged'}; collector ${a.collector ?? 'not given'}`,
      `- Rising: ${oldTimed ? old.ascendantSign : 'not shown'} -> ${applies ? chart.ascendantSign + ' ' + (chart.ascendant % 30).toFixed(1) : 'unchanged'}; Sun ${P(chart, 'SUN').sign} ${ord(P(chart, 'SUN').house)}, Moon ${P(chart, 'MOON').sign} ${ord(P(chart, 'MOON').house)}`,
      `- Place: ours ${c.birth_city}; theirs ${a.place}, ${a.country} (${far.toFixed(0)} km apart)`,
      `- Moon ${P(old, 'MOON') ? P(old, 'MOON').sign + ' ' + (P(old, 'MOON').longitude % 30).toFixed(1) : 'not stored'} -> ${P(chart, 'MOON').sign} ${(P(chart, 'MOON').longitude % 30).toFixed(1)}`, `- Changes: ${changes.join('; ') || 'none'}`, `- Link: ${a.link}`, ...notes.map(n => `- NOTE ${n}`), ...bio.map(b => `- BIO "${b}"`), '')
    console.log(`${slug}: ${t(c.birth_time)} -> ${applies ? t(a.birth_time) + ' ' + a.rating : 'unchanged'} | rising ${oldTimed ? old.ascendantSign : '-'} -> ${applies ? chart.ascendantSign : '-'} | ${changes.length} changes | ${far.toFixed(0)} km | bio lines ${bio.length} | ${notes.join('; ')}`)
    if (!LOAD) continue
    const row: any = { ...c, birth_date: c.bd, adb_id: a.adb_id }
    if (applies) {
      row.before_license = { birth_date: c.bd, birth_city: c.birth_city, source: c.source, chart_data: old, metadata: c.metadata, birth_time: c.birth_time, birth_lat: c.birth_lat, birth_lng: c.birth_lng, rating: c.metadata?.rodden_rating ?? null, rising_sign: c.rising_sign, moon_sign: c.moon_sign, sun_sign: c.sun_sign }
      Object.assign(row, { birth_date: date, ...(town === 'their town' && TOWN_STYLE[slug] ? { birth_city: TOWN_STYLE[slug] } : {}), birth_time: a.birth_time.length === 5 ? a.birth_time + ':00' : a.birth_time, birth_lat: a.lat, birth_lng: a.lng, chart_data: chart, sun_sign: P(chart, 'SUN').sign, moon_sign: P(chart, 'MOON').sign, rising_sign: chart.ascendantSign, metadata: { ...(c.metadata ?? {}), rodden_rating: a.rating, adb_url: a.link, adb_collector: a.collector, adb_id: Number(a.adb_id) } })
    }
    const use = cols.filter(k => k in row && k !== 'id')
    await test.query('delete from celebrities where slug=$1', [slug])
    await test.query(`insert into celebrities (${use.join(',')}) values (${use.map((_, i) => '$' + (i + 1)).join(',')})`, use.map(k => row[k] && typeof row[k] === 'object' && !(row[k] instanceof Date) ? JSON.stringify(row[k]) : row[k]))
  }
  writeFileSync(OUT, md.join('\n'))
  console.log('report ' + OUT + (LOAD ? ', test database written' : ''))
  await live.end(); await test.end()
}
main().catch(e => { console.error(e); process.exit(1) })
