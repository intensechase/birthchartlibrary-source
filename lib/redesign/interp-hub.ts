// Interpretations hub copy (owner 12/1: main idea 1, "you only need about 24", with idea 2's sign + house
// pairing as a how point; DRAFT until the owner OKs it). Worked example: Jennifer Lawrence (AA, finished bio),
// placements from her chart, checked 12/1. Chart rulers are the traditional ones (Lilly), as on the signs hub.

export const INTERP_LEAD = 'Pick a planet, a sign, and a house. The sign entry tells you how the planet acts, and the house entry tells you where.'

export const INTERP_24 = 'There are 288 entries here: ten planets plus the North Node and Chiron, each in twelve signs and twelve houses. Your chart uses 24 of them, one sign and one house for each. Start with three planets, and let the rest wait.'

export const INTERP_STEPS: { title: string; of: string[]; text: string; links?: [string, string][] }[] = [
  { title: 'Your Sun', of: ['SUN'], text: 'Who you’re aiming to be. Read its sign, then its house.' },
  { title: 'Your Moon', of: ['MOON'], text: 'What you need, and what you do without thinking. If you don’t know your birth time, check that the Moon stayed in one sign all day: it can change signs between morning and night.' },
  { title: 'Your chart ruler', of: [], links: [['your rising sign’s page', '/rising-signs'], ['its ruler', '/blog/planetary-dignity-rulership-exaltation']], text: 'The planet that rules your rising sign. First read your rising sign’s page, then find its ruler and read where it landed. For Scorpio, Aquarius, and Pisces rising, read both the modern and the traditional ruler.' },
  { title: 'Mercury, Venus, and Mars', of: ['MERCURY', 'VENUS', 'MARS'], text: 'How you think, what you love, how you go after things. These three move fast, so they are personal too.' },
  { title: 'Jupiter and Saturn', of: ['JUPITER', 'SATURN'], text: 'Where things grow easily, and where they take work. Jupiter spends about a year in each sign and Saturn about two and a half, so read the house first.' },
  { title: 'Everything else', of: ['URANUS', 'NEPTUNE', 'PLUTO', 'NORTH_NODE', 'CHIRON'], text: 'Uranus, Neptune, Pluto, the North Node, and Chiron. You share most of their signs with people close to your age; the houses are where they get personal.' },
]

export const INTERP_HOW: { lead: string; text: string }[] = [
  { lead: 'Each entry is half a sentence.', text: 'The sign entry is how a planet acts. The house entry is where. Mars in Virgo plus Mars in the 6th house: the drive, careful and exact, at work. Read the pair.' },
  { lead: 'Houses need a birth time.', text: 'Without one, read the sign entries and skip the houses and the rising sign. The Moon’s sign may be uncertain too.' },
  { lead: 'When two entries disagree, both are true.', text: 'A careful Mercury and a reckless Mars belong to the same person. People are like that.' },
  { lead: 'Entries describe, they don’t predict.', text: 'They say how a placement tends to show up, not what will happen to you.' },
]

export const INTERP_WALK = {
  name: 'Jennifer Lawrence',
  slug: 'jennifer-lawrence',
  intro: 'Here are her first three, read the way the list above says.',
  rows: [
    { label: 'Sun', of: ['SUN', 'Leo', '9'], text: 'in Leo, in the 9th house', links: [{ href: '/interpretations/sun-in-leo', t: 'Sun in Leo' }, { href: '/interpretations/sun-in-house-9', t: 'Sun in the 9th' }] },
    { label: 'Moon', of: ['MOON', 'Gemini', '7'], text: 'in Gemini, in the 7th house', links: [{ href: '/interpretations/moon-in-gemini', t: 'Moon in Gemini' }, { href: '/interpretations/moon-in-house-7', t: 'Moon in the 7th' }] },
    { label: 'Chart ruler', of: ['JUPITER', 'Cancer', '8'], text: 'Sagittarius rising, so Jupiter, in Cancer, in the 8th house', links: [{ href: '/rising-signs/sagittarius', t: 'Sagittarius rising' }, { href: '/interpretations/jupiter-in-cancer', t: 'Jupiter in Cancer' }, { href: '/interpretations/jupiter-in-house-8', t: 'Jupiter in the 8th' }] },
  ],
}
