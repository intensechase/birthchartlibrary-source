// Astrology facts the chart code needs (rulers, exaltations, triplicities, day/night, phase angles) and the
// one-word labels. The written texts that used to sit here (dignity meanings, element and mode texts,
// numerology, glossary terms, phase lines) moved to the database on 12/20: lib/redesign/card-words.ts.
// Server only: imported by lib/redesign/celeb-view.ts.

export type Dignity = 'rulership' | 'exaltation' | 'detriment' | 'fall' | 'peregrine'

export const RULER: Record<string, string> = {
  Aries: 'MARS', Taurus: 'VENUS', Gemini: 'MERCURY', Cancer: 'MOON', Leo: 'SUN', Virgo: 'MERCURY',
  Libra: 'VENUS', Scorpio: 'MARS', Sagittarius: 'JUPITER', Capricorn: 'SATURN', Aquarius: 'SATURN', Pisces: 'JUPITER',
}
// RULER is Lilly's (traditional) table and is "the ruler" everywhere: dignities, chips, house and
// chart rulers (owner 12/7, replacing the 11/20 modern-first choice). Where a modern astrologer would
// name an outer planet instead, that is shown second, labeled modern.
export const MODERN_RULER: Record<string, string> = { ...RULER, Scorpio: 'PLUTO', Aquarius: 'URANUS', Pisces: 'NEPTUNE' }
export const modernRuler = (sign: string): string | null => (RULER[sign] !== MODERN_RULER[sign] ? MODERN_RULER[sign] : null)
export const EXALT: Record<string, string> = {
  SUN: 'Aries', MOON: 'Taurus', MERCURY: 'Virgo', VENUS: 'Pisces', MARS: 'Capricorn', JUPITER: 'Cancer', SATURN: 'Libra',
}

export const DIGNITY_LABEL: Record<Dignity, string> = {
  // One word per idea everywhere (owner 12/10, review #7; STYLE.md word list): plain where the plain word is
  // also the standard one (at home, exalted), the standard term where no plain one exists (detriment, fall).
  rulership: 'At home', exaltation: 'Exalted', detriment: 'Detriment', fall: 'Fall', peregrine: 'No major dignity',
}

// Lilly's triplicity rulers by element: [day, night]. Water is Mars by day and night.
export const TRIPLICITY: Record<string, [string, string]> = {
  Fire: ['SUN', 'JUPITER'], Earth: ['VENUS', 'MOON'], Air: ['SATURN', 'MERCURY'], Water: ['MARS', 'MARS'],
}
// Day chart: the Sun is above the horizon, i.e. between the Descendant and the Ascendant going through
// the Midheaven (ecliptic longitudes; the Ascendant rises, the half after it is below). Null without a time.
export const isDayChart = (sunLon: number | null | undefined, ascLon: number | null | undefined): boolean | null =>
  sunLon == null || ascLon == null ? null : ((sunLon - ascLon + 720) % 360) >= 180
export const NUM_KEYWORD: Record<number, string> = {
  1: 'Independence', 2: 'Partnership', 3: 'Expression', 4: 'Structure', 5: 'Freedom', 6: 'Care',
  7: 'Insight', 8: 'Power', 9: 'Compassion', 11: 'Intuition', 22: 'Master builder', 33: 'Master teacher',
}
// Moon phase by Sun-Moon elongation: [upper bound in degrees, name]. Each phase's line is in the database
// (card_text 'phase', keyed by name; lib/redesign/card-words.ts).
export const PHASES: [number, string][] = [
  [45, 'New Moon'],
  [90, 'Crescent'],
  [135, 'First quarter'],
  [180, 'Gibbous'],
  [225, 'Full Moon'],
  [270, 'Disseminating'],
  [315, 'Last quarter'],
  [360, 'Balsamic'],
]
