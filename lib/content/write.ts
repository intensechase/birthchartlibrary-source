// The one write door for reading texts (phase 2 step 2; plan docs/site/2026-12-09-phase2-plan.md, D18).
// Every save of an `interpretations` text, from the admin editor or a script, goes through saveText():
//   1. text fields only (owner 12/9: the editor edits text; rows are created/removed by checked scripts)
//   2. STYLE checks (lib/style-marks.ts, the same rule the draft checkers use): problems block the save
//   3. refuses a stale save (the row changed since it was loaded), so the editor and a script can't
//      silently overwrite each other
//   4. history: the 0021 trigger copies the old row into interpretation_history and bumps updated_at
// Then the caller publishes: publish() rebuilds the pages that show the text and purges them from Cloudflare.
import type { NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { markProblems } from '@/lib/style-marks'
import { textErrors, textWarnings } from '@/lib/content/reading-rules'
import { safeRevalidate } from '@/lib/revalidate'
import { purgeUrls } from '@/lib/content/cloudflare'
import { forgetReadings } from '@/lib/content/read'
import { SIGNS } from '@/lib/interpretations/signs'
import { SIGN_ORDER, getElementCombo, getModalityCombo, getPairSlug } from '@/lib/interpretations/compatibility-helpers'

// description/title/keywords = the library text (third person); you_text/hook = the reader's-own-chart version
// ("you"; scripts only since 12/10: the editor still edits the library fields).
export type TextFields = { title?: string | null; description?: string; keywords?: string[] | null; you_text?: string; hook?: string | null }
export type RowKey = { type: string; planet: string | null; sign: string | null; house: number | null; aspect_type?: string | null; field?: string | null; pair_sign?: string | null }

/** STYLE problems for a set of text fields, as short messages (empty = fine). */
export function checkText(f: TextFields): string[] {
  const p: string[] = []
  if (f.description !== undefined) {
    if (!f.description.trim()) p.push('Text: empty')
    else p.push(...markProblems(f.description, 'reading').map(m => `Text: ${m}`))
  }
  if (f.you_text !== undefined) {
    if (!f.you_text.trim()) p.push('You text: empty')
    else p.push(...markProblems(f.you_text, 'reading').map(m => `You text: ${m}`))
  }
  if (f.hook) p.push(...markProblems(f.hook, 'reading').map(m => `Hook: ${m}`))
  if (f.title) p.push(...markProblems(f.title, 'title').map(m => `Title: ${m}`))
  for (const k of f.keywords ?? []) {
    if (markProblems(k, 'title').length) p.push(`Keyword "${k}": no ellipses or dashes`)
  }
  return p
}

const slugOf = (planet: string) => planet.toLowerCase().replace(/_/g, '-')

// Where each row type shows up (traced 12/11, phase 2 step 7E: every readings() caller). `pages` are the static
// pages a library-text save rebuilds + purges at once; `elsewhere` says what else shows it and how soon.
const CELEBS = 'Celebrity pages with this placement (they rebuild on their own within 7 days)'
const READERS = 'Readers\u2019 own charts: the \u201cyou\u201d text (within an hour)'
const READER_PAGES = 'Readers\u2019 own chart pages and chart results (within an hour)'
const NOWHERE = 'Not shown on any page right now: nothing on the site reads this row type (12/11), so an edit changes nothing a reader sees.'
// planet_info, sign_info, house_info left this set 12/11: the hub pages read them (lib/content/hubs.ts).
// element + modality: only their single rows (no pair_sign) are unread; the pair rows are compatibility texts (12/11).
// 12/12 (owner): the 597 unread rows (all dignity, retrograde, transit + single element/modality) were DELETED;
// backup in _private/bcl-check, old rows in interpretation_history. This guard stays so a re-created row says so.
const UNUSED = new Set(['dignity', 'retrograde', 'transit'])

/** The compatibility pair pages whose two signs give this element or modality combo. */
function pairPagesWhere(combo: string, of: (a: string, b: string) => string): string[] {
  const out: string[] = []
  for (let i = 0; i < 12; i++) for (let j = i; j < 12; j++) {
    const a = SIGN_ORDER[i], b = SIGN_ORDER[j]
    if (of(a, b) === combo) out.push(`/compatibility/${getPairSlug(a, b)}`)
  }
  return out
}
const COMPAT_API = 'The compatibility API (within an hour)'

export type UsedOn = { pages: string[]; elsewhere: string[] }

export function usedOn(row: RowKey): UsedOn {
  const { type, planet, sign, house, aspect_type } = row
  const p = planet ? slugOf(planet) : ''
  if (UNUSED.has(type)) return { pages: [], elsewhere: [NOWHERE] }
  // Sign compatibility (moved from code 12/11, lib/content/compat.ts). The pair's summary also shows on both signs'
  // compatibility pages; element and modality texts show on every pair page with that combo.
  if (type === 'sign_compatibility' && sign && row.pair_sign) return {
    pages: [`/compatibility/${getPairSlug(sign, row.pair_sign)}`,
      ...(row.field ? [] : [...new Set([sign, row.pair_sign])].map(s => `/compatibility/${s.toLowerCase()}`))],
    elsewhere: [COMPAT_API],
  }
  if ((type === 'element' || type === 'modality') && sign) {
    if (!row.pair_sign) return { pages: [], elsewhere: [NOWHERE] }
    const combo = `${sign}+${row.pair_sign}`
    const of = type === 'element'
      ? (a: string, b: string) => getElementCombo(SIGNS[a]!.element, SIGNS[b]!.element)
      : (a: string, b: string) => getModalityCombo(SIGNS[a]!.modality, SIGNS[b]!.modality)
    return { pages: pairPagesWhere(combo, of), elsewhere: [COMPAT_API] }
  }
  if (type === 'planet_sign' && planet && sign) return {
    pages: [`/interpretations/${p}-in-${sign.toLowerCase()}`, `/zodiac-signs/${sign.toLowerCase()}`, `/astrology-planets/${p}`],
    elsewhere: [CELEBS, READERS],
  }
  if (type === 'planet_house' && planet && house) return {
    pages: [`/interpretations/${p}-in-house-${house}`, `/astrology-houses/${house}`, `/astrology-planets/${p}`],
    elsewhere: [CELEBS, READERS],
  }
  // the sign page lists all 12 houses; the house page links to them
  if (type === 'combined' && planet && sign && house) return {
    pages: [`/interpretations/${p}-in-${sign.toLowerCase()}`, `/interpretations/${p}-in-house-${house}`],
    elsewhere: [READER_PAGES],
  }
  if (type === 'aspect_type' && aspect_type) return {
    pages: [`/astrology-aspects/${aspect_type}`],
    elsewhere: ['The aspect summaries in chart results (within an hour)'],
  }
  if (type === 'aspect_pair' && aspect_type) return {
    pages: [`/astrology-aspects/${aspect_type}`],
    elsewhere: [CELEBS.replace('this placement', 'this aspect'), READERS],
  }
  // Hub texts (12/11). Chart cards lead with their own short intros (site_texts card_text, read by lib/redesign/card-words.ts covers every body,
  // sign and house), so of these only a house's empty-house text also shows on chart pages.
  if (type === 'planet_info' && planet) return { pages: [`/astrology-planets/${p}`], elsewhere: [] }
  if (type === 'sign_info' && sign) return { pages: [`/zodiac-signs/${sign.toLowerCase()}`], elsewhere: [] }
  if (type === 'house_info' && house) return {
    pages: [`/astrology-houses/${house}`],
    elsewhere: row.field === 'emptyHouse' ? ['Chart pages: the \u201cAn empty house\u201d card (celebrity pages within 7 days; readers\u2019 charts within an hour)'] : [],
  }
  if (type === 'angle_sign') return { pages: [], elsewhere: [CELEBS, READERS] }
  if (['house_sign', 'sun_rising', 'big_three', 'kite'].includes(type)) return { pages: [], elsewhere: [READERS] }
  return { pages: [], elsewhere: [] }
}

/** The static pages a library-text save rebuilds and purges (see usedOn). */
export function pagesFor(row: RowKey): string[] {
  return usedOn(row).pages
}

type OldText = Partial<Record<'description' | 'you_text' | 'hook', string | null>>
type Row = RowKey & OldText & { id: string; updated_at: string | null }

const READING = [['description', 'Text'], ['you_text', 'You text'], ['hook', 'Hook']] as const

/**
 * Word-check problems the edit ADDS (lib/content/reading-rules.ts): a fate, childhood or health word, "I", ... that
 * the row's current text doesn't already have. Live texts that already trip a check (28 on 12/11) can still get a
 * typo fixed; nothing new gets in. The apply scripts are stricter: they block every hit in a new draft.
 */
export function newWordProblems(old: OldText, f: TextFields): string[] {
  const p: string[] = []
  for (const [c, label] of READING) {
    const t = f[c]
    if (typeof t !== 'string') continue
    const had = new Set(textErrors(old[c] ?? ''))
    for (const e of textErrors(t)) if (!had.has(e)) p.push(`${label}: ${e}`)
  }
  return p
}

/** Things worth a human look, never blocking (third-person warning only for the library text). */
export function wordWarnings(f: TextFields): string[] {
  const w: string[] = []
  for (const [c, label] of READING) {
    const t = f[c]
    if (typeof t === 'string') for (const x of textWarnings(t, c !== 'description')) w.push(`${label}: ${x}`)
  }
  return w
}
export type SaveResult =
  | { ok: true; paths: string[]; changed: boolean; updatedAt: string | null }
  | { ok: false; status: 404 | 409 | 422; problems: string[] }

/**
 * Save the text fields of one existing row. `loadedAt` is the row's updated_at when the editor (or script)
 * read it; pass null to skip the stale check (scripts that just read the row may pass what they read).
 */
export async function saveText(id: string, fields: TextFields, loadedAt: string | null): Promise<SaveResult> {
  const row = await queryOne<Row>(
    `SELECT id, type, planet, sign, house, aspect_type, field, pair_sign, description, you_text, hook, updated_at::text AS updated_at
       FROM interpretations WHERE id = $1`, [id])
  if (!row) return { ok: false, status: 404, problems: ['Not found'] }
  if (loadedAt && row.updated_at && loadedAt !== row.updated_at) {
    return { ok: false, status: 409, problems: ['This text changed since you opened it. Reload, then make your edit again.'] }
  }
  const problems = [...checkText(fields), ...newWordProblems(row, fields)]
  if (problems.length) return { ok: false, status: 422, problems }

  const sets: string[] = []
  const vals: unknown[] = []
  const add = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`) }
  if (fields.description !== undefined) add('description', fields.description.trim())
  if (fields.title !== undefined) add('title', fields.title?.trim() || null)
  if (fields.keywords !== undefined) add('keywords', fields.keywords?.length ? fields.keywords : null)
  if (fields.you_text !== undefined) add('you_text', fields.you_text.trim())
  if (fields.hook !== undefined) add('hook', fields.hook?.trim() || null)
  if (!sets.length) return { ok: true, paths: [], changed: false, updatedAt: row.updated_at }
  vals.push(id)
  // The trigger writes history and bumps updated_at only when something actually changed.
  const after = await queryOne<{ updated_at: string }>(
    `UPDATE interpretations SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING updated_at::text AS updated_at`, vals)
  const changed = !!after && after.updated_at !== row.updated_at
  if (changed) forgetReadings(row.type) // the rebuild that follows must read the new text, not the hour-long cache
  // "You" texts show only on readers' own charts (rendered per request, read through the 1-hour cache), never on
  // the static pages pagesFor() lists, so a you-only save has nothing to rebuild or purge.
  const library = fields.description !== undefined || fields.title !== undefined || fields.keywords !== undefined
  return { ok: true, paths: changed && library ? pagesFor(row) : [], changed, updatedAt: after?.updated_at ?? row.updated_at }
}

/**
 * The editor's PATCH body -> TextFields, or an error message. Only the five text fields, right types, at least one.
 * Body: { fields: { <any of title, description, keywords, you_text, hook> }, ... }.
 */
export function readEditFields(body: unknown): TextFields | string {
  const f = (body as { fields?: Record<string, unknown> } | null)?.fields
  if (!f || typeof f !== 'object' || Array.isArray(f)) return 'No fields sent'
  const out: TextFields = {}
  for (const [k, v] of Object.entries(f)) {
    if (k === 'description' || k === 'you_text' || k === 'hook') {
      if (typeof v !== 'string') return `${k} must be text`
      out[k] = v
    } else if (k === 'title') {
      if (v !== null && typeof v !== 'string') return 'title must be text'
      out.title = v as string | null
    } else if (k === 'keywords') {
      if (!Array.isArray(v)) return 'keywords must be a list'
      out.keywords = v.map(String).map(x => x.trim()).filter(Boolean)
    } else return `Unknown field: ${k}`
  }
  return Object.keys(out).length ? out : 'No fields sent'
}

/** What a save of these fields would say, without saving (the editor's Check button). */
export async function checkEdit(id: string, fields: TextFields): Promise<{ problems: string[]; warnings: string[] } | null> {
  const row = await queryOne<OldText>(`SELECT description, you_text, hook FROM interpretations WHERE id = $1`, [id])
  if (!row) return null
  return { problems: [...checkText(fields), ...newWordProblems(row, fields)], warnings: wordWarnings(fields) }
}

/** Rebuild the pages (so Cloudflare fetches fresh HTML), then purge them. Never throws. */
export async function publish(res: NextApiResponse, paths: string[]): Promise<{ purged: boolean }> {
  if (!paths.length) return { purged: true }
  await safeRevalidate(res, paths)
  const r = await purgeUrls(paths)
  return { purged: r.ok }
}
