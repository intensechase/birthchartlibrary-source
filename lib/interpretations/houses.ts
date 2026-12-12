// House facts. The house texts (description, inDepth, oppositeAxis, emptyHouse) are database rows since 12/11
// (house_info; lib/content/hubs.ts). Restore the old code copy: git show hub-texts-pre-move:lib/interpretations/houses.ts
// The keyword lists are the house_info main rows' keywords column since 12/11 (lib/content/hubs.ts).
export const HOUSES: Record<number, { name: string }> = {
  1: {
    name: 'First House',
  },
  2: {
    name: 'Second House',
  },
  3: {
    name: 'Third House',
  },
  4: {
    name: 'Fourth House',
  },
  5: {
    name: 'Fifth House',
  },
  6: {
    name: 'Sixth House',
  },
  7: {
    name: 'Seventh House',
  },
  8: {
    name: 'Eighth House',
  },
  9: {
    name: 'Ninth House',
  },
  10: {
    name: 'Tenth House',
  },
  11: {
    name: 'Eleventh House',
  },
  12: {
    name: 'Twelfth House',
  },
};
