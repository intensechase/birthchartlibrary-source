// SERVER ONLY (the type is safe anywhere). The opening of the full reading for a
// reader without an account: their Sun sign and the first thing that stands out.
// Cut here so the rest of the reading is never sent.
import type { RAspect, Reading } from './build'

export interface ReadingTeaser {
  big: Reading['big']
  sun?: Reading['sun']
  /** Only on charts kept in a browser before the box opened with the Sun text (12/27); those last 7 days. */
  pair?: Reading['sun']
  first: RAspect | null
  more: { feats: number; planets: number; houses: number }
}

export function teaserOf(r: Reading): ReadingTeaser {
  const first = r.feats.find(x => x.entry) ?? null
  return {
    big: r.big,
    sun: r.sun,
    first,
    more: { feats: r.feats.length - (first ? 1 : 0), planets: r.planets.length, houses: r.houses.length },
  }
}
