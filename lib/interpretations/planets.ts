// Planet facts. The planet texts (description, mythology, asTransit, retrograde) are database rows since 12/11
// (planet_info; lib/content/hubs.ts). Restore the old code copy: git show hub-texts-pre-move:lib/interpretations/planets.ts
export const PLANETS: Record<string, { name: string; symbol: string }> = {
  SUN: {
    name: 'Sun',
    symbol: '☉',
  },
  MOON: {
    name: 'Moon',
    symbol: '☽',
  },
  MERCURY: {
    name: 'Mercury',
    symbol: '☿',
  },
  VENUS: {
    name: 'Venus',
    symbol: '♀',
  },
  MARS: {
    name: 'Mars',
    symbol: '♂',
  },
  JUPITER: {
    name: 'Jupiter',
    symbol: '♃',
  },
  SATURN: {
    name: 'Saturn',
    symbol: '♄',
  },
  URANUS: {
    name: 'Uranus',
    symbol: '♅',
  },
  NEPTUNE: {
    name: 'Neptune',
    symbol: '♆',
  },
  PLUTO: {
    name: 'Pluto',
    symbol: '♇',
  },
  NORTH_NODE: {
    name: 'North Node',
    symbol: '☊',
  },
  CHIRON: {
    name: 'Chiron',
    symbol: '⚷',
  },
  LILITH: {
    name: 'Black Moon Lilith',
    symbol: '⚸',
  },
}
