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
const cache = new Map<string, { at: number; set: Promise<ReadingSet> }>()

/** All readings of one type, from memory when loaded within the hour. */
export function readings(type: string): Promise<ReadingSet> {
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
