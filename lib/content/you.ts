// SERVER ONLY. The "you" texts and reading entries from the database (phase 2 step 4, family 5; plan
// docs/site/2026-12-09-phase2-plan.md). Rebuilds the same maps the code copy exported (lib/reading/planet-text.ts
// YOU_*, lib/reading/entries.ts ENTRIES), keyed the same way, so each reader only swaps where the map comes from.
// Row layout: docs/site/2026-12-09-phase2-plan.md step 3. Every entry is plain voice (the kite since 12/13).
import { readings, type Reading } from '@/lib/content/read'

// One reading entry ("you" voice; aspect_pair / sun_rising / big_three / house_sign / kite rows).
// Keys: aspects 'A|type|B' (A before B in BODY order; ASC and MC are always B), pairs 'SUN_ASC:Aries|Pisces',
// openers 'SUN:Aries', patterns 'PATTERN:kite', sign on a house 'HOUSE:n|Sign'. (Moved from the deleted
// lib/reading/entries.ts code copy, phase 2 step 6a.)
export interface Entry {
  hook: string         // the opening line or two; also the card line in "What stands out"
  text: string         // the rest, paragraphs split by a blank line
  plain?: true         // plain voice (STYLE section 8, 12/9): cards show the text alone; hook only feeds teasers
}

export interface YouTexts {
  ENTRIES: Record<string, Entry>
  YOU_IN_SIGN: Record<string, string>
  YOU_IN_HOUSE: Record<string, string>
  /** Sign + house combos with a "you" version ('SUN_Aries_H1'). On a planet's card a combo replaces the house text. */
  YOU_COMBO: Record<string, string>
  YOU_ON_ANGLE: Record<string, string>
  YOU_RISING: Record<string, string>
  YOU_MC: Record<string, string>
  YOU_FORTUNE: Record<string, string>
}

const entryOf = (r: Reading, plain: boolean): Entry =>
  plain ? { plain: true, hook: r.hook ?? '', text: r.you_text ?? '' } : { hook: r.hook ?? '', text: r.you_text ?? '' }

export async function youTexts(): Promise<YouTexts> {
  const [sign, house, pair, sunRising, bigThree, houseSign, kite, angle, combined] = await Promise.all(
    ['planet_sign', 'planet_house', 'aspect_pair', 'sun_rising', 'big_three', 'house_sign', 'kite', 'angle_sign', 'combined'].map(t => readings(t)))
  // A row carries a "you" text when you_text is set, even to '' (the 36 Big Three entries are hook-only, text '').
  const you = (set: { rows: Reading[] }) => set.rows.filter(r => r.you_text != null || r.hook)
  const t: YouTexts = { ENTRIES: {}, YOU_IN_SIGN: {}, YOU_IN_HOUSE: {}, YOU_COMBO: {}, YOU_ON_ANGLE: {}, YOU_RISING: {}, YOU_MC: {}, YOU_FORTUNE: {} }

  for (const r of you(sign)) t.YOU_IN_SIGN[`${r.planet}_${r.sign}`] = r.you_text!
  for (const r of you(house)) t.YOU_IN_HOUSE[`${r.planet}_H${r.house}`] = r.you_text!
  // Only combos rewritten in the new voice carry a you_text (same rule as celeb-view getCombo).
  for (const r of combined.rows) if (r.you_text) t.YOU_COMBO[`${r.planet}_${r.sign}_H${r.house}`] = r.you_text
  for (const r of you(pair)) {
    if (r.field === 'on_angle') t.YOU_ON_ANGLE[`${r.planet}_${r.aspect_planet}`] = r.you_text!
    else t.ENTRIES[`${r.planet}|${r.aspect_type}|${r.aspect_planet}`] = entryOf(r, true)
  }
  for (const r of you(sunRising)) t.ENTRIES[`SUN_ASC:${r.sign}|${r.pair_sign}`] = entryOf(r, true)
  for (const r of you(bigThree)) t.ENTRIES[`${r.planet}:${r.sign}`] = entryOf(r, true)
  for (const r of you(houseSign)) t.ENTRIES[`HOUSE:${r.house}|${r.sign}`] = entryOf(r, true)
  for (const r of you(kite)) t.ENTRIES['PATTERN:kite'] = entryOf(r, true)
  const angleMap: Record<string, Record<string, string>> = { ASC: t.YOU_RISING, MC: t.YOU_MC, POF: t.YOU_FORTUNE }
  for (const r of you(angle)) if (r.sign && angleMap[r.planet!]) angleMap[r.planet!][r.sign] = r.you_text!
  return t
}
