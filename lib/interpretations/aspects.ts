// Major aspects in astrology — definitions, interpretations, and planet pair meanings

export interface AspectInfo {
  name: string
  slug: string
  symbol: string
  degree: number
  orb: number
  nature: 'harmonious' | 'challenging' | 'neutral'
  pairs: string[]   // the planet pairs this aspect's page covers, in page order ('Sun–Moon'); texts are DB rows
  // The texts (summary, description, keywords, in your chart, working with it, planet pairs) are database
  // rows (aspect_type / aspect_pair): lib/content/aspects.ts. Code copies deleted in phase 2 step 6a.
}

// The words readers see for an aspect's nature (owner 12/29: easy and hard, not harmonious and challenging).
export const NATURE_WORD: Record<AspectInfo['nature'], string> = { harmonious: 'easy', challenging: 'hard', neutral: 'neutral' }
export const natureAspect = (n: AspectInfo['nature']) => `${n === 'harmonious' ? 'an' : 'a'} ${NATURE_WORD[n]} aspect`

export const ASPECT_ORDER = ['conjunction', 'sextile', 'square', 'trine', 'opposition'] as const

// Natal orbs (owner decision 11/20): fixed modern orbs per aspect type, but the
// Sun and Moon reach farther, so a major aspect involving either gets 10°.
// Sources: Lilly, Christian Astrology p. 107 (Sun 15-17°, Moon 12° against 7-12°
// for the rest; docs/reference/lilly/abstracts/aspects.md); astro.com's web
// default style uses 10° orbs; Astrograph widens Sun/Moon orbs by 50%.
// Sextiles keep their own orb. Transits and synastry use their own rules.
const LIGHTS = new Set(['SUN', 'MOON'])
export const LIGHTS_MAJOR_ORB = 10
export function natalOrb(type: string, a: string, b: string): number {
  const base = ASPECTS[type]?.orb ?? 0
  return type !== 'sextile' && (LIGHTS.has(a) || LIGHTS.has(b)) ? Math.max(base, LIGHTS_MAJOR_ORB) : base
}

export const ASPECTS: Record<string, AspectInfo> = {
  conjunction: {
    name: 'Conjunction',
    slug: 'conjunction',
    symbol: '☌',
    degree: 0,
    orb: 8,
    nature: 'neutral',
    pairs: ['Sun–Moon', 'Sun–Mercury', 'Sun–Venus', 'Sun–Mars', 'Sun–Jupiter', 'Sun–Saturn', 'Moon–Venus', 'Moon–Mars', 'Moon–Saturn', 'Venus–Mars', 'Jupiter–Saturn', 'Saturn–Pluto'],
  },

  sextile: {
    name: 'Sextile',
    slug: 'sextile',
    symbol: '⚹',
    degree: 60,
    orb: 4,
    nature: 'harmonious',
    pairs: ['Sun–Moon', 'Mercury–Venus', 'Mercury–Mars', 'Venus–Mars', 'Venus–Jupiter', 'Mars–Jupiter', 'Jupiter–Saturn', 'Moon–Neptune'],
  },

  square: {
    name: 'Square',
    slug: 'square',
    symbol: '□',
    degree: 90,
    orb: 8,
    nature: 'challenging',
    pairs: ['Sun–Moon', 'Sun–Mars', 'Sun–Saturn', 'Moon–Mars', 'Moon–Saturn', 'Moon–Pluto', 'Venus–Mars', 'Venus–Saturn', 'Venus–Pluto', 'Mars–Saturn', 'Jupiter–Saturn', 'Saturn–Pluto'],
  },

  trine: {
    name: 'Trine',
    slug: 'trine',
    symbol: '△',
    degree: 120,
    orb: 8,
    nature: 'harmonious',
    pairs: ['Sun–Moon', 'Sun–Jupiter', 'Sun–Saturn', 'Moon–Venus', 'Moon–Neptune', 'Moon–Pluto', 'Venus–Mars', 'Venus–Jupiter', 'Mars–Jupiter', 'Mars–Saturn', 'Jupiter–Saturn', 'Saturn–Pluto'],
  },

  opposition: {
    name: 'Opposition',
    slug: 'opposition',
    symbol: '☍',
    degree: 180,
    orb: 8,
    nature: 'challenging',
    pairs: ['Sun–Moon', 'Sun–Saturn', 'Sun–Pluto', 'Moon–Saturn', 'Moon–Pluto', 'Venus–Mars', 'Venus–Saturn', 'Venus–Pluto', 'Mars–Saturn', 'Jupiter–Saturn', 'Mars–Pluto', 'Saturn–Pluto'],
  },
}
