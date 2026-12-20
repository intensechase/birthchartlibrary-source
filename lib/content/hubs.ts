// SERVER ONLY. Sign, planet and house hub texts from the database (moved from code 12/11; plan in
// docs/site/2026-12-09-phase2-plan.md "after step 8"). Rows: type planet_info / sign_info / house_info, one per text:
// field NULL = the main description ("About ..."), field = 'mythology', 'asTransit', 'retrograde' (planets),
// 'mythology', 'inLove', 'shadow' (signs), 'inDepth', 'oppositeAxis', 'emptyHouse' (houses).
// The sign and house keyword lists are the main row's keywords column (moved from code 12/11).
// The facts (name, symbol, element, modality, ruler) stay in lib/interpretations/{planets,signs,houses}.ts.
// Read through lib/content/read.ts (one query per type, an hour in memory, cleared on every save). No code fallback:
// a missing main text throws, so a rebuild fails and Next keeps serving the last good page.
import { readings } from '@/lib/content/read'

export interface PlanetHub { description: string; mythology: string; asTransit: string; retrograde: string }
export interface SignHub { description: string; mythology: string; inLove: string; shadow: string; keywords: string[] }
export interface HouseHub {
  description: string; inDepth: string; oppositeAxis: string; emptyHouse: string
  /** The empty-house text for the reader's own chart (you_text, 12/20); '' when the row has none. */
  emptyHouseYou: string
  keywords: string[]
}

export interface HubTexts {
  /** By body id (SUN, NORTH_NODE, LILITH); null when the body has no hub texts. '' for a text it lacks (retrograde). */
  planet(id: string): PlanetHub | null
  /** By sign name (Aries). */
  sign(name: string): SignHub | null
  /** By house number 1-12. */
  house(n: number): HouseHub | null
}

const kw = (k: string[] | null | undefined, what: string): string[] => {
  if (!k?.length) throw new Error(`hub keywords missing in the database: ${what}`)
  return k
}

export async function hubTexts(): Promise<HubTexts> {
  const [p, s, h] = await Promise.all([readings('planet_info'), readings('sign_info'), readings('house_info')])
  return {
    planet: id => p.get({ planet: id }) ? {
      description: p.text({ planet: id }), mythology: p.text({ planet: id, field: 'mythology' }),
      asTransit: p.text({ planet: id, field: 'asTransit' }), retrograde: p.text({ planet: id, field: 'retrograde' }),
    } : null,
    sign: name => s.get({ sign: name }) ? {
      description: s.text({ sign: name }), mythology: s.text({ sign: name, field: 'mythology' }),
      inLove: s.text({ sign: name, field: 'inLove' }), shadow: s.text({ sign: name, field: 'shadow' }),
      keywords: kw(s.get({ sign: name })?.keywords, `sign ${name}`),
    } : null,
    house: n => h.get({ house: n }) ? {
      description: h.text({ house: n }), inDepth: h.text({ house: n, field: 'inDepth' }),
      oppositeAxis: h.text({ house: n, field: 'oppositeAxis' }), emptyHouse: h.text({ house: n, field: 'emptyHouse' }),
      emptyHouseYou: h.get({ house: n, field: 'emptyHouse' })?.you_text ?? '',
      keywords: kw(h.get({ house: n })?.keywords, `house ${n}`),
    } : null,
  }
}

/** For a hub page: its texts, or throw (no code fallback; see above). */
export function must<T>(hub: T | null, what: string): T {
  if (!hub) throw new Error(`hub texts missing in the database: ${what}`)
  return hub
}
