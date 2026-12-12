// SERVER ONLY. Aspect texts from the database (phase 2 step 4, family 3; plan docs/site/2026-12-09-phase2-plan.md).
// The fixed facts (name, symbol, degree, orb, nature, pair order and labels) stay in lib/interpretations/aspects.ts;
// the reading texts come from the interpretations table (aspect_type rows + aspect_pair library rows), read through
// lib/content/read.ts. Pair rows are keyed in BODY order (row layout: docs/site/2026-12-09-phase2-plan.md step 3), so pairText looks
// both ways round.
import { ASPECTS } from '@/lib/interpretations/aspects'
import { readings } from '@/lib/content/read'

export interface AspectText {
  description: string
  keywords: string[]
  summary: string
  inYourChart: string
  workingWithIt: string
  /** The type's library pairs, in the page's order: label like "Sun–Moon", text from the database. */
  pairs: { planets: string; interpretation: string }[]
}

const bodyId = (name: string) => name.trim().toUpperCase().replace(/ /g, '_')

export interface AspectTexts {
  byType: Record<string, AspectText>
  /** Library text for a pair of bodies (ids like SUN, NORTH_NODE) in an aspect; '' when there is none. */
  pairText(type: string, a: string, b: string): string
}

export async function aspectTexts(): Promise<AspectTexts> {
  const [types, pairs] = await Promise.all([readings('aspect_type'), readings('aspect_pair')])
  const pairText = (type: string, a: string, b: string) =>
    pairs.text({ planet: a, aspect_type: type, aspect_planet: b }) || pairs.text({ planet: b, aspect_type: type, aspect_planet: a })
  const byType: Record<string, AspectText> = {}
  for (const [t, a] of Object.entries(ASPECTS)) {
    const main = types.get({ aspect_type: t })
    byType[t] = {
      description: main?.description ?? '',
      keywords: main?.keywords ?? [],
      summary: types.text({ aspect_type: t, field: 'summary' }),
      inYourChart: types.text({ aspect_type: t, field: 'inYourChart' }),
      workingWithIt: types.text({ aspect_type: t, field: 'workingWithIt' }),
      pairs: a.pairs.map(planets => {
        const [x, y] = planets.split('–').map(bodyId)
        return { planets, interpretation: pairText(t, x, y) }
      }),
    }
  }
  return { byType, pairText }
}
