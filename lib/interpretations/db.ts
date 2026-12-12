/**
 * Database lookups for the interpretation pages and the glossary. SERVER ONLY: use in getStaticProps/getServerSideProps.
 * Reading texts come through lib/content/read.ts (no code fallback). The hub-info helpers (dbGetPlanetInfo etc.)
 * were removed 12/11 with the hub-text move (lib/content/hubs.ts).
 */

import { query } from '@/lib/db'

// 30-minute TTL cache — interpretations change only when admin edits them
const TTL = 30 * 60 * 1000
const cache = new Map<string, { value: unknown; expiresAt: number }>()

async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && hit.expiresAt > Date.now()) return hit.value as T
  const value = await fn()
  cache.set(key, { value, expiresAt: Date.now() + TTL })
  return value
}
import { readings } from '@/lib/content/read'

// ─── Planet in sign ─────────────────────────────────────────────────────────

export async function dbGetPlanetInSign(planet: string, sign: string): Promise<string> {
  // Phase 2 step 4 (12/9): the database is the master copy; read through lib/content/read.ts (no code fallback).
  return (await readings('planet_sign')).text({ planet, sign })
}

// ─── Planet in house ────────────────────────────────────────────────────────

export async function dbGetPlanetInHouse(planet: string, house: number): Promise<string> {
  return (await readings('planet_house')).text({ planet, house })
}

// ─── Combined (planet + sign + house) ───────────────────────────────────────

export async function dbGetCombinedInterpretation(planet: string, sign: string, house: number): Promise<string> {
  // Phase 2 step 4, family 2 (12/9): database only, through lib/content/read.ts.
  return (await readings('combined')).text({ planet, sign, house })
}

// ─── Glossary ───────────────────────────────────────────────────────────────

export interface GlossaryTermDB {
  id: number
  term: string
  definition: string
  link: string | null
}

export async function dbGetGlossary(): Promise<GlossaryTermDB[]> {
  return cached('glossary', () =>
    query<GlossaryTermDB>('SELECT id, term, definition, link FROM glossary_terms ORDER BY sort_order ASC, term ASC')
  )
}

