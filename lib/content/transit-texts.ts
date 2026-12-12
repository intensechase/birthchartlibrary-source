// SERVER ONLY. Daily horoscope texts, from site_texts (moved from lib/interpretations/transits.ts 12/11;
// plan docs/site/2026-12-11-agpl-plan.md):
//   transit       "TRANSIT_NATAL" planet pair ("SUN_MOON") -> aspect (conjunct, trine, ...) -> text
//   transit-moon  "sign" -> sign name -> text; "house" -> "1".."12" -> text
// The older 'transit' rows in the interpretations table are a 2026 seed in the retired wording: not read.
import { siteTexts } from '@/lib/content/site-texts'

export interface TransitTexts {
  pairs: Map<string, Record<string, string>>
  moonSign: Record<string, string>
  moonHouse: Record<string, string>
}

export async function transitTexts(): Promise<TransitTexts> {
  const [pairs, moon] = await Promise.all([siteTexts<Record<string, string>>('transit'), siteTexts<Record<string, string>>('transit-moon')])
  return { pairs, moonSign: moon.get('sign') ?? {}, moonHouse: moon.get('house') ?? {} }
}
