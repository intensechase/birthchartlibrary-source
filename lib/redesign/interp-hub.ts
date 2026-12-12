// Interpretations hub copy (owner 12/1: main idea 1, "you only need about 24", with idea 2's sign + house
// pairing as a how point; DRAFT until the owner OKs it). Worked example: Jennifer Lawrence (AA, finished bio),
// placements from her chart, checked 12/1. Chart rulers are the traditional ones (Lilly), as on the signs hub.

export const INTERP_INTRO = [
  'There are 288 entries here: ten planets plus the North Node and Chiron, each in twelve signs and twelve houses. Your chart uses 24 of them, one sign and one house for each.',
  'Start with three: your Sun, your Moon, and the planet that rules your rising sign. The rest can wait.',
]

export const INTERP_STEPS: { title: string; text: string }[] = [
  { title: 'Your Sun', text: 'Who you are when nobody is asking you to be anything else. Read its sign, then its house.' },
  { title: 'Your Moon', text: 'What you need, and what you do without thinking. If you don’t know your birth time, check that the Moon stayed in one sign all day: it can change signs between morning and night.' },
  { title: 'Your chart ruler', text: 'The planet that rules your rising sign. It has no entry of its own here, so read your rising sign’s page, then find its ruler and read where it landed. For Scorpio, Aquarius and Pisces rising, read both the modern and the traditional ruler.' },
  { title: 'Mercury, Venus and Mars', text: 'How you think, what you love, how you go after things. These three move fast, so they are personal too.' },
  { title: 'Jupiter and Saturn', text: 'Where things grow easily, and where they take work. Jupiter spends about a year in each sign and Saturn about two and a half, so read the house first.' },
  { title: 'Everything else', text: 'Uranus, Neptune, Pluto, Chiron and the North Node. Everyone born within a few years of you shares their signs; the houses are where they get personal.' },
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
    { label: 'Sun', text: 'in Leo, in the 9th house', links: [{ href: '/interpretations/sun-in-leo', t: 'Sun in Leo' }, { href: '/interpretations/sun-in-house-9', t: 'Sun in the 9th' }] },
    { label: 'Moon', text: 'in Gemini, in the 7th house', links: [{ href: '/interpretations/moon-in-gemini', t: 'Moon in Gemini' }, { href: '/interpretations/moon-in-house-7', t: 'Moon in the 7th' }] },
    { label: 'Chart ruler', text: 'Sagittarius rising, so Jupiter, in Cancer, in the 8th house', links: [{ href: '/zodiac-signs/sagittarius', t: 'Sagittarius' }, { href: '/interpretations/jupiter-in-cancer', t: 'Jupiter in Cancer' }, { href: '/interpretations/jupiter-in-house-8', t: 'Jupiter in the 8th' }] },
  ],
}
