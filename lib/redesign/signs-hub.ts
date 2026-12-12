// Signs hub copy (owner 12/1: main idea 2, "element and mode are the whole system"; DRAFT until the
// owner OKs it). Lilly lines: Christian Astrology (1647), Book 1, ch. 16 (pp. 93-100), from
// docs/reference/lilly; his harsh labels left out (feedback rule). Examples: Sun in that sign (each chart's
// own data), finished bio, AA/A time, free photo, not on the blocklist, none repeated from the houses hub.
import { SIGNS } from '@/lib/interpretations/signs'

export const SIGNS_INTRO = [
  'Twelve signs come from two questions. What is it made of: fire, earth, air or water? And how does it move: does it start things, hold them, or adapt? Four elements, three ways of moving, twelve signs, and every sign is one answer to each.',
  'Learn the two questions and you never have to memorize the twelve. Aries is fire that starts. Taurus is earth that holds. The rest work the same way.',
]

export const SIGNS_HOW: { lead: string; text: string }[] = [
  { lead: 'Fire, earth, air, water.', text: 'Fire acts, earth builds, air thinks and talks, water feels. Each element gets three signs, spaced evenly around the wheel, so every fourth sign shares one.' },
  { lead: 'Start, hold, adapt.', text: 'Astrologers call these cardinal, fixed and mutable. In the Northern Hemisphere the cardinal signs open each season, the fixed signs sit in the middle of it, and the mutable signs close it out and hand it on.' },
  { lead: 'Every sign has a planet in charge.', text: 'The seven planets of the old books split the twelve signs between them: the Sun and Moon take one each, and the other five take two. Modern astrologers also give Scorpio, Aquarius and Pisces to Pluto, Uranus and Neptune.' },
  { lead: 'You have all twelve.', text: 'Your Sun sign is the one people ask about, but every planet in your chart lands in a sign, and, with a birth time, every house begins in one. The Sun sign is only where the Sun happened to be.' },
  { lead: 'The signs are not the constellations.', text: 'They are twelve equal 30 degree slices counted from the March equinox point. That point slides slowly backward against the stars, about a degree every 72 years, so the signs and the constellations no longer line up. The 13th sign story that goes around every few years comes from the constellations, so it changes nothing.' },
]

export interface SignEntry { name: string; keys: string; line: string; lilly: string; example: { name: string; slug: string; text: string } }

const ENTRIES: Omit<SignEntry, 'keys'>[] = [
  { name: 'Aries', line: 'Fire that starts. First sign, first in line, first to find out what happens next.', lilly: 'William Lilly, the 17th-century English astrologer, called it hot, dry and “intemperate,” and among its places he lists “a place of refuge for Theeves.”',
    example: { name: 'Vincent van Gogh', slug: 'vincent-van-gogh', text: 'Vincent van Gogh was an Aries Sun.' } },
  { name: 'Taurus', line: 'Earth that holds. Slow to start, slower to let go.', lilly: 'Lilly’s places for it are stables, low houses and pastures, which suits a sign that likes to stay put.',
    example: { name: 'Audrey Hepburn', slug: 'audrey-hepburn', text: 'Audrey Hepburn’s Sun was in Taurus.' } },
  { name: 'Gemini', line: 'Air that adapts. Two of everything, and both of them talking.', lilly: 'Lilly sends you looking in halls “where Play is used,” and in chests and coffers.',
    example: { name: 'Marilyn Monroe', slug: 'marilyn-monroe', text: 'Marilyn Monroe, born June 1, had her Sun in Gemini.' } },
  { name: 'Cancer', line: 'Water that starts. It moves first, and usually to protect what is its own.', lilly: 'The only house of the Moon, “mute and slow of Voyce,” and at home near rivers, springs and wells.',
    example: { name: 'Tom Hanks', slug: 'tom-hanks', text: 'Tom Hanks is a Cancer Sun.' } },
  { name: 'Leo', line: 'Fire that holds. A steady light that would like to be seen.', lilly: 'The only house of the Sun, “Commanding,” and found in forests, deserts and kings’ palaces.',
    example: { name: 'Madonna', slug: 'madonna', text: 'Madonna was born with the Sun in Leo.' } },
  { name: 'Virgo', line: 'Earth that adapts. The sign that sorts, fixes and files.', lilly: 'Lilly’s places: a study where books are, a dairy, the granary, and wherever the cheese is kept.',
    example: { name: 'Zendaya', slug: 'zendaya', text: 'Zendaya’s Sun is in Virgo.' } },
  { name: 'Libra', line: 'Air that starts. It opens the conversation and wants it to come out even.', lilly: 'The chief house of Venus, and, out in the fields, the ground near the windmills.',
    example: { name: 'Matt Damon', slug: 'matt-damon', text: 'Matt Damon is a Libra Sun.' } },
  { name: 'Scorpio', line: 'Water that holds. Deep, still, and in no hurry to tell you anything.', lilly: 'Lilly’s places run to gardens, orchards, vineyards and ruined houses near water.',
    example: { name: 'Leonardo DiCaprio', slug: 'leonardo-dicaprio', text: 'Leonardo DiCaprio’s Sun is in Scorpio.' } },
  { name: 'Sagittarius', line: 'Fire that adapts. Always aiming at the next horizon.', lilly: 'The house and joy of Jupiter, kept in a stable “of great Horses, or Horses for the Wars.”',
    example: { name: 'Steven Spielberg', slug: 'steven-spielberg', text: 'Steven Spielberg was born under a Sagittarius Sun.' } },
  { name: 'Capricorn', line: 'Earth that starts. It begins the climb in midwinter and keeps going.', lilly: 'The house of Saturn, found in cow houses, among the farm tools, and where sails for ships are stored.',
    example: { name: 'Dolly Parton', slug: 'dolly-parton', text: 'Dolly Parton has her Sun in Capricorn.' } },
  { name: 'Aquarius', line: 'Air that holds. An idea it will not let go of.', lilly: 'The house where Saturn “most rejoyceth,” and places “new digged,” like quarries.',
    example: { name: 'Oprah Winfrey', slug: 'oprah-winfrey', text: 'Oprah Winfrey is an Aquarius Sun.' } },
  { name: 'Pisces', line: 'Water that adapts. It takes the shape of whatever holds it.', lilly: 'Lilly’s places: fish ponds, springs, moats, and “places where Hermitages have been.”',
    example: { name: 'Steve Jobs', slug: 'steve-jobs', text: 'Steve Jobs had his Sun in Pisces.' } },
]

/** The index line from the sign facts (owner 12/11: built from the facts, traditional ruler first, as Lilly):
 *  "water, fixed; ruled by Mars (traditional), Pluto (modern)". */
export function signFactsLine(name: string): string {
  const s = SIGNS[name]
  return `${s.element.toLowerCase()}, ${s.modality.toLowerCase()}; ruled by ${s.ruledBy.replace(/^(Sun|Moon)\b/, 'the $1')}`
}

export const SIGN_ENTRIES: SignEntry[] = ENTRIES.map(e => ({ ...e, keys: signFactsLine(e.name) }))
