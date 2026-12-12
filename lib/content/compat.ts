// SERVER ONLY. Sign compatibility texts from the database (moved from lib/interpretations/compatibility.ts 12/11,
// game plan phase 3 "one source per text"). Rows, one per text:
//   sign_compatibility  sign + pair_sign = the two signs in zodiac order (Aries + Leo); field NULL = the summary,
//                       'dynamic', 'tip', 'strengths' and 'challenges' (the two lists: one item per line)
//   element             sign + pair_sign = two elements in Fire, Earth, Air, Water order; field NULL = the
//                       description, 'communication', 'loveStyle', 'nature' (the one-word label)
//   modality            sign + pair_sign = two modalities in Cardinal, Fixed, Mutable order; field NULL = the
//                       dynamic, 'tension'
// The element and modality rows with no pair_sign are older single-element texts nothing reads.
// The match score per element pair is a number, not text: it stays in code (ELEMENT_SCORE in
// lib/interpretations/compatibility-helpers.ts). Read through lib/content/read.ts (an hour in memory, cleared on save).
// No code fallback: a missing text throws, so a rebuild fails and Next keeps serving the last good page.
import { readings, type ReadingSet } from '@/lib/content/read'
import { ELEMENT_SCORE } from '@/lib/interpretations/compatibility-helpers'

export interface PairData { summary: string; dynamic: string; strengths: string[]; challenges: string[]; tip: string }
export interface ElementData { nature: string; score: number; description: string; communication: string; loveStyle: string }
export interface ModalityData { dynamic: string; tension: string }

export interface CompatTexts {
  /** By pair key in zodiac order ("Aries+Leo"). */
  pair(key: string): PairData
  /** By element combo ("Fire+Air"). */
  element(combo: string): ElementData
  /** By modality combo ("Cardinal+Fixed"). */
  modality(combo: string): ModalityData
}

/** One line per list item. */
export const listOf = (t: string) => t.split('\n').map(s => s.trim()).filter(Boolean)

function need(set: ReadingSet, sign: string, pair_sign: string, field: string | null, what: string): string {
  const r = set.get({ sign, pair_sign, field })
  if (!r?.description) throw new Error(`compatibility text missing in the database: ${what} ${sign}+${pair_sign} ${field ?? '(main)'}`)
  return r.description
}

export async function compatTexts(): Promise<CompatTexts> {
  const [p, e, m] = await Promise.all([readings('sign_compatibility'), readings('element'), readings('modality')])
  const split = (key: string) => { const [a, b] = key.split('+'); return [a, b] as const }
  return {
    pair: key => {
      const [a, b] = split(key), t = (f: string | null) => need(p, a, b, f, 'pair')
      return { summary: t(null), dynamic: t('dynamic'), strengths: listOf(t('strengths')), challenges: listOf(t('challenges')), tip: t('tip') }
    },
    element: combo => {
      const [a, b] = split(combo), t = (f: string | null) => need(e, a, b, f, 'element')
      const score = ELEMENT_SCORE[combo]
      if (score === undefined) throw new Error(`no element score for ${combo}`)
      return { nature: t('nature'), score, description: t(null), communication: t('communication'), loveStyle: t('loveStyle') }
    },
    modality: combo => {
      const [a, b] = split(combo), t = (f: string | null) => need(m, a, b, f, 'modality')
      return { dynamic: t(null), tension: t('tension') }
    },
  }
}
