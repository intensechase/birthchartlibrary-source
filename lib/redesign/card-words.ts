// SERVER ONLY. The written texts on chart cards that are not readings: the "What X is" explainers, stellium lines,
// dignity meanings, day/night, element and mode texts, numerology meanings, glossary terms, Moon phase lines.
// They live in the database (site_texts kind 'card_text', one row per group), never in code: the public AGPL copy
// of the code holds no writing (owner decision 12/15 #3; moved 12/20 from lib/reading/card-intros.ts and
// lib/redesign/texts.ts by scripts/content/load-site-texts.ts card_text). Edit them in the database; the git copy
// is content/site-texts.json (scripts/content/export.ts).
import { siteTexts } from '@/lib/content/site-texts'
import type { Dignity } from '@/lib/redesign/texts'

type Words = Record<string, string>
export interface CardTexts {
  /** "What X is" for planets and points, by body id (SUN, MOON, ... CHIRON, LILITH). */
  body: Words
  /** "What X is" for signs, by sign name. */
  sign: Words
  /** "What the Nth house is", by house number. */
  house: Record<number, string>
  stelliumSign: Words
  stelliumOpp: Words
  /** What each body's text covers, for the stellium card ("who you are" / "who they are"). */
  stelliumJob: Record<string, { you: string; they: string }>
  dignityMeaning: Record<Dignity, string>
  sect: { day: string; night: string }
  /** The outer-planet dignity note, short form; holds {name}. */
  outerShort: string
  outer: string
  /** [what it is, which signs], by element, mode or polarity. */
  group: Record<string, [string, string]>
  numMeaning: Record<number, string>
  yearTheme: Record<number, string>
  numWhat: Words
  term: { day: string; night: string; phase: string; stellium: string; chartRuler: string; retro: string; noTime: string }
  /** One line per Moon phase, by phase name (lib/redesign/texts.ts PHASE_AT has the angles and names). */
  phase: Words
}

export async function cardTexts(): Promise<CardTexts> {
  let m = await siteTexts<any>('card_text')
  // `next dev` only: BCL_CARD_DRAFTS=<file.json> ({ key: body }) previews new card texts before they are written.
  if (process.env.NODE_ENV === 'development' && process.env.BCL_CARD_DRAFTS) {
    const fs = await import('fs')
    m = new Map([...m, ...Object.entries(JSON.parse(fs.readFileSync(process.env.BCL_CARD_DRAFTS, 'utf8')))])
  }
  const get = (k: string) => {
    const v = m.get(k)
    if (v === undefined) throw new Error(`site_texts card_text: no row '${k}'`)
    return v
  }
  return {
    body: get('body'), sign: get('sign'), house: get('house'),
    stelliumSign: get('stellium_sign'), stelliumOpp: get('stellium_opp'), stelliumJob: get('stellium_job'),
    dignityMeaning: get('dignity_meaning'), sect: get('sect'),
    outerShort: get('outer_short').text, outer: get('outer').text,
    group: get('group'), numMeaning: get('num_meaning'), yearTheme: get('year_theme'), numWhat: get('num_what'),
    term: get('term'), phase: get('phase'),
  }
}
