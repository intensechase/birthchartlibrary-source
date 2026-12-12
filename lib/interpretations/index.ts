// Planet, sign and house facts (planets.ts, signs.ts, houses.ts). Their hub texts are database rows since 12/11
// (lib/content/hubs.ts). The reading texts (planet in sign / house, combined, "you", entries) are database rows:
// lib/content/read.ts and lib/content/you.ts. Their old code copies were deleted in phase 2 step 6a
// (restore any: git show phase2-pre-6a:lib/interpretations/<file>.ts).

import { PLANETS } from './planets'
import { SIGNS } from './signs'
import { HOUSES } from './houses'

export function getPlanetInfo(planet: string) {
  return PLANETS[planet] ?? null
}

export function getSignInfo(sign: string) {
  return SIGNS[sign] ?? null
}

export function getHouseInfo(house: number) {
  return HOUSES[house] ?? null
}

export { PLANETS, SIGNS, HOUSES }
