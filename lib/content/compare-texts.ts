// SERVER ONLY. The texts of a chart comparison, from site_texts (moved from lib/swisseph/synastry-text.ts,
// overlay-text.ts and synastry.ts 12/11; plan docs/site/2026-12-11-agpl-plan.md):
//   synastry        pair key (two planets A to Z, "MARS-VENUS") -> aspect type -> full text (hook, blank line, paragraphs)
//   synastry-short  pair key as written ("SUN-MOON") -> { conjunction, harmony, tension }: the short fallback
//   overlay         planet ("SUN") -> house of the other chart ("1".."12") -> text
// Load once per page or request and pass to comparePair (lib/swisseph/compare.ts).
import { siteTexts } from '@/lib/content/site-texts'
import type { AspectType } from '@/lib/swisseph/synastry'

export type PairShort = { conjunction: string; harmony: string; tension: string }
export interface CompareTexts {
  synastry: Map<string, Partial<Record<AspectType, string>>>
  short: Map<string, PairShort>
  overlay: Map<string, Record<string, string>>
}

export async function compareTexts(): Promise<CompareTexts> {
  const [synastry, short, overlay] = await Promise.all([
    siteTexts<Partial<Record<AspectType, string>>>('synastry'),
    siteTexts<PairShort>('synastry-short'),
    siteTexts<Record<string, string>>('overlay'),
  ])
  return { synastry, short, overlay }
}
