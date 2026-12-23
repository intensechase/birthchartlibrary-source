// SERVER ONLY. The one reader for reading texts (phase 2 step 4; plan docs/site/2026-12-09-phase2-plan.md).
// The interpretations table is the master copy (D18). Pages switch to this one family at a time; each switch
// is proved by scripts/content/page-snapshot.ts (identical text and data before/after).
//
// One query loads a whole type (the biggest, combined, is ~1,700 rows), kept in memory for an hour. The write
// door clears it on every save (lib/content/write.ts) and /api/cron/publish-pages clears it before rebuilding,
// so an edit is never rebuilt from stale text. No fallback to the code copy: if the database is down the
// rebuild fails and Next keeps serving the last good page.
import { query } from '@/lib/db'

export interface Reading {
  type: string; planet: string | null; sign: string | null; house: number | null
  aspect_planet: string | null; aspect_type: string | null; pair_sign: string | null; field: string | null
  title: string | null; description: string | null; you_text: string | null; hook: string | null; keywords: string[] | null
}
export type ReadingKey = Partial<Pick<Reading, 'planet' | 'sign' | 'house' | 'aspect_planet' | 'aspect_type' | 'pair_sign' | 'field'>>

const KEY = ['planet', 'sign', 'house', 'aspect_planet', 'aspect_type', 'pair_sign', 'field'] as const
const keyOf = (k: ReadingKey) => KEY.map(c => k[c] ?? '').join('|')

export class ReadingSet {
  private byKey = new Map<string, Reading>()
  constructor(readonly rows: Reading[]) { for (const r of rows) this.byKey.set(keyOf(r), r) }
  get(k: ReadingKey): Reading | undefined { return this.byKey.get(keyOf(k)) }
  /** The library text ('' when there is none), like the old code-copy lookups. */
  text(k: ReadingKey): string { return this.get(k)?.description ?? '' }
}

const TTL = 60 * 60 * 1000
// On globalThis, not module scope: Next bundles API routes and pages separately, each with its own copy of this
// module, so publish-pages' forgetReadings() cleared only its own cache and rebuilt pages kept old text (12/20).
const g = globalThis as { __bclReadingCache?: Map<string, { at: number; set: Promise<ReadingSet> }> }
const cache = (g.__bclReadingCache ??= new Map())

// LOCAL PREVIEW ONLY (writing refresh, owner 12/15; plan docs/notes/PLAN-sitewide-writing.md step 2).
// In `next dev`, planet-session drafts replace the matching rows so every local page (owner chart, practice
// charts, celebrity and library pages) shows them before anything reaches the database. Files:
// drafts/interpretations/<planet>-voice.json = { sign, house, youSign, youHouse, combo, youCombo }, keys
// SUN_Capricorn / SUN_H5 / SUN_Aries_H1;
// sign/house = library text (description), youSign/youHouse = you_text. Only *-voice.json files are read (the
// older files there are applied batches). A production build never runs this: NODE_ENV is 'production' there.
// OFF unless BCL_DRAFTS=1 (12/23: these drafts are the voice retired 12/22); withoutDrafts() turns it off for one render (/dev-owner ?drafts=0).
const DRAFT_TYPES: Record<string, { lib: string; you: string; key: (r: Reading) => string }> = {
  planet_sign: { lib: 'sign', you: 'youSign', key: r => `${r.planet}_${r.sign}` },
  planet_house: { lib: 'house', you: 'youHouse', key: r => `${r.planet}_H${r.house}` },
  // Sign + house combos (Sun session III, 12/15): keys SUN_Aries_H1; combo = library, youCombo = you_text.
  combined: { lib: 'combo', you: 'youCombo', key: r => `${r.planet}_${r.sign}_H${r.house}` },
  // Empty-house texts (12/20, drafts/interpretations/empty-house-voice.json): keys EMPTY_H1..EMPTY_H12, set house/youHouse.
  house_info: { lib: 'house', you: 'youHouse', key: r => (r.field === 'emptyHouse' ? `EMPTY_H${r.house}` : '') },
  // Part of Fortune by sign (12/20, drafts/interpretations/fortune-voice.json): keys POF_Aries.., sets sign/youSign.
  angle_sign: { lib: 'sign', you: 'youSign', key: r => (r.planet === 'POF' && r.sign ? `POF_${r.sign}` : '') },
}
let draftsOff = 0
const draftFiles = new Map<string, { mtime: number; data: any }>()
const draftTexts = new Set<string>()

async function loadDrafts(): Promise<any[]> {
  const fs = await import('fs'), path = await import('path')
  const dir = path.join(process.cwd(), 'drafts', 'interpretations')
  if (!fs.existsSync(dir)) return []
  const out: any[] = []
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('-voice.json'))) {
    const file = path.join(dir, f), mtime = fs.statSync(file).mtimeMs
    let hit = draftFiles.get(file)
    if (!hit || hit.mtime !== mtime) {
      try { hit = { mtime, data: JSON.parse(fs.readFileSync(file, 'utf8')) } } catch (e) { console.error(`[drafts] bad JSON in ${f}`, e); continue }
      draftFiles.set(file, hit)
    }
    out.push(hit.data)
  }
  return out
}

async function withDrafts(type: string, set: ReadingSet): Promise<ReadingSet> {
  const spec = DRAFT_TYPES[type]
  if (!spec || draftsOff > 0 || process.env.NODE_ENV !== 'development' || process.env.BCL_DRAFTS !== '1') return set
  const files = await loadDrafts()
  if (!files.length) return set
  const lib: Record<string, string> = {}, you: Record<string, string> = {}
  for (const d of files) { Object.assign(lib, d?.[spec.lib] || {}); Object.assign(you, d?.[spec.you] || {}) }
  if (!Object.keys(lib).length && !Object.keys(you).length) return set
  const rows = set.rows.map(r => {
    const k = spec.key(r), l = lib[k], y = you[k]
    if (typeof l !== 'string' && typeof y !== 'string') return r
    const copy = { ...r } // never touch the cached database rows
    if (typeof l === 'string') { copy.description = l; draftTexts.add(l) }
    if (typeof y === 'string') { copy.you_text = y; draftTexts.add(y) }
    return copy
  })
  return new ReadingSet(rows)
}

// LOCAL PREVIEW ONLY: BCL_DRAFT_ROWS=<rows.json> (the apply-rows.ts input) lays draft rows of ANY type over the
// database rows in `next dev`, so a whole chart can be read before it is applied (12/22 re-voice).
async function withDraftRows(type: string, set: ReadingSet): Promise<ReadingSet> {
  const file = process.env.BCL_DRAFT_ROWS
  if (!file || draftsOff > 0 || process.env.NODE_ENV !== 'development') return set
  const fs = await import('fs')
  const drafts = new Map<string, Partial<Reading>>()
  for (const r of JSON.parse(fs.readFileSync(file, 'utf8')).rows as Partial<Reading>[]) if (r.type === type) drafts.set(keyOf(r), r)
  return drafts.size ? new ReadingSet(set.rows.map(r => ({ ...r, ...drafts.get(keyOf(r)) }))) : set
}

/** Run one render with the planet drafts turned off (live database text only). Local preview only. */
export async function withoutDrafts<T>(fn: () => Promise<T>): Promise<T> {
  draftsOff++
  try { return await fn() } finally { draftsOff-- }
}
/** True when a text shown on a page is (or starts with) a draft served by the overlay. Local preview only. */
export function isDraftText(t: string | null | undefined): boolean {
  if (!t) return false
  for (const d of draftTexts) if (t === d || t.startsWith(d.slice(0, 80))) return true
  return false
}

/** All readings of one type, from memory when loaded within the hour. */
export function readings(type: string): Promise<ReadingSet> {
  if (process.env.NODE_ENV === 'development') return dbReadings(type).then(s => withDrafts(type, s)).then(s => withDraftRows(type, s))
  return dbReadings(type)
}

function dbReadings(type: string): Promise<ReadingSet> {
  const hit = cache.get(type)
  if (hit && Date.now() - hit.at < TTL) return hit.set
  const set = query<Reading>(
    `SELECT type, planet, sign, house, aspect_planet, aspect_type, pair_sign, field,
            title, description, you_text, hook, keywords
       FROM interpretations WHERE type = $1`, [type]).then(rows => new ReadingSet(rows))
  cache.set(type, { at: Date.now(), set })
  set.catch(() => cache.delete(type)) // never keep a failed load
  return set
}

/** Forget cached readings (one type, or all) so the next render reads the database. */
export function forgetReadings(type?: string) { if (type) cache.delete(type); else cache.clear() }
