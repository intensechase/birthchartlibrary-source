// Script side of the one write door (phase 2 step 2b; plan docs/site/2026-12-09-phase2-plan.md).
// The apply scripts (scripts/interp/apply-*.ts) write the DATABASE through this, so batch writes get the
// same checks, stale guard and history as the admin editor (lib/content/write.ts saveText). Then
// publishPages() rebuilds + purges the touched pages on the server. The database is the only copy of the
// reading texts since phase 2 step 6a (12/10); planets.ts hub prose is the one code copy a script still writes.
import { execFileSync } from 'child_process'
import { query } from '@/lib/db'
import { checkText, saveText, type TextFields } from '@/lib/content/write'

// A row's natural key: the 8 columns of the 0021 unique index, the same key content/readings.json uses.
// A column left out means NULL (an aspect row names aspect_planet + aspect_type; a sign row doesn't).
export const KEY_COLS = ['type', 'planet', 'sign', 'house', 'aspect_planet', 'aspect_type', 'pair_sign', 'field'] as const
export type RowKeyFull = { type: string } & Partial<Record<Exclude<(typeof KEY_COLS)[number], 'type' | 'house'>, string | null>> & { house?: number | null }
// The five text columns a reading row can hold (the only ones with text in them, 12/11).
export const TEXT_COLS = ['title', 'description', 'keywords', 'you_text', 'hook'] as const
export type FoundRow = { id: string; updated_at: string; title: string | null; description: string | null; keywords: string[] | null; you_text: string | null; hook: string | null }

/** Short readable name for a key, e.g. "aspect_pair SUN MOON trine". */
export const keyLabel = (k: RowKeyFull) => KEY_COLS.map(c => k[c]).filter(v => v !== null && v !== undefined && v !== '').join(' ')

/** The rows with exactly this key (0 or 1, since the key is unique). */
export function findRows(k: RowKeyFull): Promise<FoundRow[]> {
  return query<FoundRow>(
    `SELECT id, updated_at::text AS updated_at, ${TEXT_COLS.join(', ')} FROM interpretations
      WHERE ${KEY_COLS.map((c, i) => `${c} IS NOT DISTINCT FROM $${i + 1}`).join(' AND ')}`,
    KEY_COLS.map(c => k[c] ?? null))
}

export type RowEdit = { key: RowKeyFull; fields: TextFields; label: string }
export type WriteReport = { written: number; unchanged: number; paths: string[]; failures: string[] }

/**
 * Write a batch of edits through the door. All-or-nothing on checks: if ANY edit fails the STYLE check, names
 * no field, names the same row twice, or has no row, nothing is written. Rows are never created here.
 */
export async function writeRows(edits: RowEdit[]): Promise<WriteReport> {
  const failures: string[] = []
  const found: { e: RowEdit; id: string; updatedAt: string }[] = []
  const seen = new Set<string>()
  for (const e of edits) {
    const k = JSON.stringify(KEY_COLS.map(c => e.key[c] ?? null))
    if (seen.has(k)) failures.push(`${e.label}: the same row is named twice`)
    seen.add(k)
    if (!Object.keys(e.fields).length) failures.push(`${e.label}: no text field to change`)
    for (const p of checkText(e.fields)) failures.push(`${e.label}: ${p}`)
    const rows = await findRows(e.key)
    if (rows.length !== 1) failures.push(`${e.label}: ${rows.length} database rows (want 1)`)
    else found.push({ e, id: rows[0].id, updatedAt: rows[0].updated_at })
  }
  if (failures.length) return { written: 0, unchanged: 0, paths: [], failures }

  let written = 0, unchanged = 0
  const paths = new Set<string>()
  for (const { e, id, updatedAt } of found) {
    const r = await saveText(id, e.fields, updatedAt)
    if (!r.ok) { failures.push(`${e.label}: ${r.problems.join('; ')}`); break }
    if (r.changed) { written++; r.paths.forEach(p => paths.add(p)) } else unchanged++
  }
  return { written, unchanged, paths: [...paths], failures }
}

// Older shape, kept for apply-library / apply-combined: one text per item, keyed by planet + sign + house.
// `description` is the new text; `column` says where it goes: the library text (default) or the "you" version.
export type TextItem = { type: string; planet: string | null; sign: string | null; house: number | null; description: string; label: string; column?: 'description' | 'you_text' }

export function writeTexts(items: TextItem[]): Promise<WriteReport> {
  return writeRows(items.map(it => ({
    key: { type: it.type, planet: it.planet, sign: it.sign, house: it.house },
    fields: { [it.column ?? 'description']: it.description },
    label: it.label,
  })))
}

/**
 * Rebuild + purge pages on the live server: runs a tiny fetch INSIDE the app container, which reads its own
 * CRON_SECRET, so no secret is on this PC or on a command line. Paths go in on stdin. Best effort: returns
 * the server's answer, or the error text; a failure here never undoes the database write.
 */
export function publishPages(paths: string[]): string {
  if (!paths.length) return 'nothing to publish'
  const js = `let s='';process.stdin.on('data',d=>s+=d).on('end',async()=>{const p=JSON.parse(s);` +
    `const r=await fetch('http://127.0.0.1:3000/api/cron/publish-pages?paths='+encodeURIComponent(p.join(',')),` +
    `{headers:{authorization:'Bearer '+process.env.CRON_SECRET}});console.log(r.status,(await r.text()).slice(0,200))})`
  const out: string[] = []
  for (let i = 0; i < paths.length; i += 100) {
    try {
      out.push(execFileSync('ssh', ['hetzner-bcl', `docker exec -i birthchartlibrary-app node -e "${js}"`],
        { input: JSON.stringify(paths.slice(i, i + 100)), encoding: 'utf8', timeout: 120000 }).trim())
    } catch (e) {
      out.push(`publish failed (pages refresh within a day, or on the next deploy): ${(e as Error).message.split('\n')[0]}`)
    }
  }
  return out.join(' | ')
}
