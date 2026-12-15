/**
 * Astro-Databank export importer (trial, 2026-11-23). Reads the XML export, works
 * every chart out with the site's own engine and compares it with the signs and
 * degrees in the file. Keyed on adb_id; uses jd_ut for the moment of birth.
 *
 *   npx tsx scripts/adb-import.ts <file.xml>            # check only, writes nothing
 *   npx tsx scripts/adb-import.ts <file.xml> --load     # also loads the LOCAL test database
 *   ADB_OUT=<file.json>                                 # optional summary file (keep it private)
 *
 * --load refuses any database but the test one on this PC (port 5499). The free
 * sample is for building tools: never load it into the live site.
 */
import { readFileSync, writeFileSync } from 'fs'
import { createHash } from 'crypto'
import pg from 'pg'
import { XMLParser } from 'fast-xml-parser'
import { calculateBirthChart, PLANET_IDS } from '../lib/swisseph/calculate'

const [file] = process.argv.slice(2)
const LOAD = process.argv.includes('--load')
const list = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x])
const ABBR = ['ari', 'tau', 'gem', 'can', 'leo', 'vir', 'lib', 'sco', 'sag', 'cap', 'aqu', 'pis']

// "52n04", "1w20", "52n0445" (minutes, then optional seconds); a whole degree is "46n0"
function coord(s: string): number {
  const m = /^(\d+)([nsew])(\d{2}|0)(\d{2})?$/.exec(s.trim())
  if (!m) throw new Error(`bad coordinate ${s}`)
  const v = Number(m[1]) + Number(m[3]) / 60 + Number(m[4] ?? 0) / 3600
  return /[sw]/.test(m[2]) ? -v : v
}
const lonOf = (sign?: string, dm?: string) => {
  const m = /^(\d+)°(\d+)/.exec(dm ?? '')
  const i = ABBR.indexOf((sign ?? '').slice(0, 3))
  return m && i >= 0 ? i * 30 + Number(m[1]) + Number(m[2]) / 60 : null
}
// arcminutes apart
const gap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return (d > 180 ? 360 - d : d) * 60 }

// The licensed library: facts and positions only, never their source notes or biographies.
// lon = one degree per body in PLANET_IDS order; houses and full charts are worked out when needed.
const TABLE = `CREATE TABLE IF NOT EXISTS adb_records (
  adb_id bigint PRIMARY KEY, name text NOT NULL, rating text NOT NULL, timed boolean NOT NULL, jd_ut double precision NOT NULL,
  birth_date text NOT NULL, calendar text NOT NULL, birth_time text, place text, country text, lat double precision NOT NULL, lng double precision NOT NULL,
  link text NOT NULL UNIQUE, collector text, wiki text, changed bigint, lon real[] NOT NULL, asc_lon real, mc_lon real, fp text NOT NULL)`

async function main() {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const doc: any = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', parseAttributeValue: false, parseTagValue: false, textNodeName: '#' }).parse(readFileSync(file, 'utf8'))
  const root = doc.astrodatabank_export
  const txt = (x: any) => (x && typeof x === 'object' ? x['#'] : x) ?? null
  const entries: any[] = list(root.adb_entry)
  console.log(`entries ${entries.length}, file says ${root.adb_entry_count?.count}`)
  const deleted = new Set<number>(String(txt(root.deleted_records) ?? '').split(',').map(x => Number(x.trim())).filter(Boolean))
  console.log(`deleted list ${deleted.size}, file says ${root.adb_entry_count?.del_count}`)
  const out: any[] = []
  const skipped: Record<string, number> = {}
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1 }
  const off: string[] = []
  const worst = { sun: 0, moon: 0, asc: 0 }
  let compared = 0, ascCompared = 0
  for (const e of entries) {
    const p = e.public_data, b = p.bdata, t = b.sbtime
    if (p.datatype.sdatatype !== 'Public Figure') { skip(p.datatype.sdatatype); continue }
    const jd = Number(t?.jd_ut)
    if (!jd) { skip('no moment (jd_ut)'); continue }
    const pos = b.positions ?? {}
    // The file marks an unknown time two ways: the flag, or no rising sign given.
    const timed = t.time_unknown !== '1' && !!pos.asc_sign
    const lat = coord(b.place.slati), lng = coord(b.place.slong)
    const chart = await calculateBirthChart(jd, lat, lng)
    const lon = (id: string) => chart.planets.find(x => x.planet === id)!.longitude
    if (timed) {
      const s = lonOf(pos.sun_sign, pos.sun_degmin), m = lonOf(pos.moon_sign, pos.moon_degmin), a = lonOf(pos.asc_sign, pos.asc_degmin)
      const g = { sun: s === null ? 0 : gap(s, lon('SUN')), moon: m === null ? 0 : gap(m, lon('MOON')), asc: a === null ? 0 : gap(a, chart.ascendant) }
      if (s !== null && m !== null) compared++
      if (a !== null) ascCompared++
      for (const k of ['sun', 'moon', 'asc'] as const) worst[k] = Math.max(worst[k], g[k])
      if (g.sun > 2 || g.moon > 2 || g.asc > 10) off.push(`#${e.adb_id} ${b.sbdate['#']} lat ${lat.toFixed(1)}: sun ${g.sun.toFixed(1)} moon ${g.moon.toFixed(1)} rising ${g.asc.toFixed(1)}`)
    }
    const r = e.research_data ?? {}
    out.push({
      adb_id: Number(e.adb_id), name: p.sflname, rating: txt(p.roddenrating), timed, jd, date: b.sbdate['#'], calendar: b.sbdate.ccalendar, year: Number(b.sbdate.iyear),
      time: timed ? txt(t) : null, place: txt(b.place), country: txt(b.country), lat, lng, link: e.text_data.adb_link, collector: p.scollector ?? null,
      wiki: e.text_data.wikipedia_link ?? null, changed: Number(e.update_timestamp?.itst ?? e.timestamp?.itst) || null,
      cats: list<any>(r.categories?.category).map(txt), rels: list<any>(r.relationships?.relationship).map(x => ({ to: Number(x.rel_adb_id) || null, text: txt(x) })),
      events: list<any>(r.events?.event).length, chart,
    })
  }
  console.log(`usable ${out.length}, with a time ${out.filter(x => x.timed).length}; skipped ${JSON.stringify(skipped)}`)
  console.log(`compared with the file: Sun and Moon ${compared}, rising ${ascCompared}; largest gap in arcminutes sun ${worst.sun.toFixed(2)} moon ${worst.moon.toFixed(2)} rising ${worst.asc.toFixed(2)}`)
  console.log(`outside tolerance (2 for Sun and Moon, 10 for rising): ${off.length}`)
  off.slice(0, 20).forEach(x => console.log('  ', x))
  const good = out.filter(x => ['AA', 'A'].includes(x.rating) && x.timed)
  console.log(`AA or A with a time ${good.length}; born 1926 or later ${good.filter(x => x.year >= 1926).length}; with a Wikipedia link ${good.filter(x => x.wiki).length}`)
  if (process.env.ADB_OUT) writeFileSync(process.env.ADB_OUT, JSON.stringify(out.map(({ chart, ...x }) => ({ ...x, sun: chart.planets[0].sign }))))
  if (!LOAD) return

  const u = new URL(process.env.DATABASE_URL ?? '')
  if (!['127.0.0.1', 'localhost'].includes(u.hostname) || u.port !== '5499') throw new Error('--load only writes to the test database on this PC (port 5499)')
  const c = new pg.Client({ connectionString: u.toString() })
  await c.connect()
  await c.query(TABLE)
  await c.query('BEGIN')
  // People under 18 stay out; so does anything on the file's deleted list (duplicates,
  // and people who asked to be removed), including from an earlier load.
  const d = new Date(), cut = `${d.getFullYear() - 18}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
  const rows = out.filter(x => (x.year < 1000 || x.date <= cut) && !deleted.has(x.adb_id)).map(x => {
    const r: any = {
      adb_id: x.adb_id, name: x.name, rating: x.rating, timed: x.timed, jd_ut: x.jd, birth_date: x.date, calendar: x.calendar, birth_time: x.time,
      place: x.place, country: x.country, lat: x.lat, lng: x.lng, link: x.link, collector: x.collector, wiki: x.wiki, changed: x.changed,
      lon: Object.keys(PLANET_IDS).map(id => { const q = x.chart.planets.find((y: any) => y.planet === id); return q ? Math.round(q.longitude * 1e4) / 1e4 : null }),
      asc_lon: x.timed ? Math.round(x.chart.ascendant * 1e4) / 1e4 : null, mc_lon: x.timed ? Math.round(x.chart.midheaven * 1e4) / 1e4 : null,
    }
    return { ...r, fp: createHash('md5').update(JSON.stringify(r)).digest('hex') }
  })
  const COLS = 'adb_id, name, rating, timed, jd_ut, birth_date, calendar, birth_time, place, country, lat, lng, link, collector, wiki, changed, lon, asc_lon, mc_lon, fp'
  let added = 0, changed = 0
  for (let i = 0; i < rows.length; i += 1000) {
    const q = await c.query(`INSERT INTO adb_records (${COLS}) SELECT ${COLS} FROM json_populate_recordset(null::adb_records, $1::json)
      ON CONFLICT (adb_id) DO UPDATE SET ${COLS.split(', ').slice(1).map(k => `${k} = EXCLUDED.${k}`).join(', ')}
      WHERE adb_records.fp <> EXCLUDED.fp RETURNING (xmax = 0) AS new`, [JSON.stringify(rows.slice(i, i + 1000))])
    for (const r of q.rows) { if (r.new) added++; else changed++ }
  }
  const removed = (await c.query('DELETE FROM adb_records WHERE adb_id = ANY($1::bigint[])', [[...deleted]])).rowCount
  await c.query('COMMIT')
  const total = (await c.query('SELECT count(*)::int AS n, pg_size_pretty(pg_total_relation_size($1)) AS size FROM adb_records', ['adb_records'])).rows[0]
  console.log(`test database: added ${added}, changed ${changed}, unchanged ${rows.length - added - changed}, removed ${removed}, total ${total.n}, size ${total.size}; kept out ${out.length - rows.length} (under 18)`)
  await c.end()
}
main().catch(e => { console.error(e); process.exit(1) })
