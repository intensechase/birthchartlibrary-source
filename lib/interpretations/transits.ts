import type { Transit } from '@/lib/swisseph/transits'
import type { TransitTexts } from '@/lib/content/transit-texts'
// The pair and Moon texts live in site_texts (lib/content/transit-texts.ts, moved from here 12/11).

const PLANET_NAMES: Record<string, string> = {
  SUN: 'the Sun', MOON: 'the Moon', MERCURY: 'Mercury', VENUS: 'Venus',
  MARS: 'Mars', JUPITER: 'Jupiter', SATURN: 'Saturn', URANUS: 'Uranus',
  NEPTUNE: 'Neptune', PLUTO: 'Pluto', NORTH_NODE: 'the North Node', CHIRON: 'Chiron',
}

const ASPECT_PHRASES: Record<string, string> = {
  conjunct: 'conjunct',
  opposite: 'opposite',
  square: 'square to',
  trine: 'trine to',
  sextile: 'sextile to',
}

const HOUSE_THEMES: Record<number, string> = {
  1: 'how you come across',
  2: 'money and what you value',
  3: 'talk, errands and siblings',
  4: 'home and family',
  5: 'fun, romance and making things',
  6: 'work and daily routines',
  7: 'partnerships and close relationships',
  8: 'shared money and intimacy',
  9: 'travel, study and beliefs',
  10: 'career and reputation',
  11: 'friendships and community',
  12: 'rest and time alone',
}

const PLANET_ENERGY: Record<string, string> = {
  SUN: 'sense of purpose',
  MOON: 'moods and needs',
  MERCURY: 'thinking and communication',
  VENUS: 'love and attraction',
  MARS: 'drive and ambition',
  JUPITER: 'appetite for more',
  SATURN: 'discipline and responsibility',
  URANUS: 'urge to change things',
  NEPTUNE: 'imagination and intuition',
  PLUTO: 'sense of power and control',
  NORTH_NODE: 'direction',
  CHIRON: 'old sore spots',
}

// "the Moon" starts a sentence as "The Moon"; after "your natal" the "the" goes.
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const noThe = (s: string) => s.replace(/^the /, '')

export function describeTransit(texts: TransitTexts, t: Transit): string {
  const transitName = PLANET_NAMES[t.transitPlanet] || t.transitPlanet
  const natalName = PLANET_NAMES[t.natalPlanet] || t.natalPlanet
  const aspectPhrase = ASPECT_PHRASES[t.aspect] || t.aspect
  const houseTheme = HOUSE_THEMES[t.transitHouse] || ''
  const natalEnergy = PLANET_ENERGY[t.natalPlanet] || ''
  const transitEnergy = PLANET_ENERGY[t.transitPlanet] || ''

  const opening = `${cap(transitName)} in ${t.transitSign} is currently ${aspectPhrase} your natal ${noThe(natalName)} in ${t.natalSign}.`

  // Try specific transit pair description first
  const pairKey = `${t.transitPlanet}_${t.natalPlanet}`
  const pair = texts.pairs.get(pairKey)
  if (pair && pair[t.aspect]) {
    return `${opening} ${pair[t.aspect]}`
  }

  // Fallback to generic descriptions
  let body = ''
  if (t.aspect === 'conjunct') {
    body = `Astrologers read a conjunction as two things working as one: here your ${natalEnergy} meets ${transitName}'s ${transitEnergy}, and ${houseTheme} is the likeliest place to notice it.`
  } else if (t.aspect === 'trine' || t.aspect === 'sextile') {
    body = `An easy angle: your ${natalEnergy} and ${transitName}'s ${transitEnergy} cooperate, mostly around ${houseTheme}. Easy aspects are easy to miss, so it pays to notice what goes smoothly.`
  } else if (t.aspect === 'square') {
    body = `A square is read as friction that asks for an adjustment. Here it rubs against your ${natalEnergy}, mostly around ${houseTheme}. Friction is also how things get moving.`
  } else if (t.aspect === 'opposite') {
    body = `An opposition is read as a pull between two sides, with your ${natalEnergy} on one of them and ${houseTheme} where it shows. The usual advice is to give each side its due rather than pick one.`
  }

  return `${opening} ${body}`
}

// Moon of the day: its sign, then the house of your chart it crosses.
export function describeMoonTransit(texts: TransitTexts, moonSign: string, moonHouse: number): string {
  const signText = texts.moonSign[moonSign] || `The Moon is moving through ${moonSign} today. This colors your emotional landscape in subtle but noticeable ways.`
  const houseText = texts.moonHouse[String(moonHouse)] || `The Moon is passing through your ${ordinal(moonHouse)} house. Pay attention to what stirs beneath the surface in this area of your life.`
  return `${signText}\n\n${houseText}`
}

function ordinal(n: number): string {
  return n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`
}
