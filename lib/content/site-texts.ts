// SERVER ONLY. Reader for site_texts (articles and other writing that is not a chart reading; migration 0025,
// plan docs/site/2026-12-11-agpl-plan.md). One query per kind, kept in memory for an hour, like readings().
// No fallback to a code copy: if the database is down the rebuild fails and Next keeps the last good page.
import { query } from '@/lib/db'

const TTL = 60 * 60 * 1000
// Shared through globalThis so publish-pages' forgetSiteTexts() reaches the pages' copy too (see lib/content/read.ts).
const g = globalThis as { __bclSiteTextCache?: Map<string, { at: number; map: Promise<Map<string, unknown>> }> }
const cache = (g.__bclSiteTextCache ??= new Map())

/** Every text of one kind, key -> body, in key order. */
export function siteTexts<T>(kind: string): Promise<Map<string, T>> {
  const hit = cache.get(kind)
  if (hit && Date.now() - hit.at < TTL) return hit.map as Promise<Map<string, T>>
  const map = query<{ key: string; body: unknown }>(
    `SELECT key, body FROM site_texts WHERE kind = $1 ORDER BY key`, [kind],
  ).then(rows => {
    if (!rows.length) throw new Error(`site_texts: no rows of kind '${kind}'`)
    return new Map(rows.map(r => [r.key, r.body]))
  })
  cache.set(kind, { at: Date.now(), map })
  map.catch(() => cache.delete(kind)) // never keep a failed load
  return map as Promise<Map<string, T>>
}

/** Forget cached texts (one kind, or all) so the next render reads the database. */
export function forgetSiteTexts(kind?: string) { if (kind) cache.delete(kind); else cache.clear() }
