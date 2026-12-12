// Chinese zodiac hub copy (owner 12/1: light touch, main idea 1, "the year starts late"; DRAFT until the
// owner OKs it). Animals from chineseYearOf (the CNY_DATES table), checked 12/1: Elvis 1935-01-08 and Bowie
// 1947-01-08 fall before CNY (Feb 4, Jan 22) so both are Dogs; Oprah 1954-01-29 before Feb 3 = 1953 Water
// Snake; Dolly 1946-01-19 before Feb 2 = 1945 Wood Rooster. Element by last digit matches getChineseZodiac.

export const CZ_INTRO = [
  'Your Chinese zodiac animal comes from the year you were born, but the year does not start on January 1. It starts at the Lunar New Year, on the new moon that falls between January 21 and February 20.',
  'Born in January or early February? You may belong to the year before. Check the date before you buy the mug.',
]

export const CZ_TRAP: { a: { name: string; slug: string }; b?: { name: string; slug: string }; title: string; text: string }[] = [
  { a: { name: 'Elvis Presley', slug: 'elvis-presley' }, b: { name: 'David Bowie', slug: 'david-bowie' },
    title: 'Same birthday, same mistake',
    text: 'Both born on January 8, twelve years apart, in 1935 and 1947. Go by the calendar and they are both Pigs. Both arrived before that year’s New Year, so both are Dogs.' },
  { a: { name: 'Oprah Winfrey', slug: 'oprah-winfrey' },
    title: 'Five days short',
    text: 'Born January 29, 1954. The Year of the Horse began on February 3, so she is a Water Snake from 1953.' },
  { a: { name: 'Dolly Parton', slug: 'dolly-parton' },
    title: 'A Rooster, not a Dog',
    text: 'Born January 19, 1946, two weeks before the Dog year started. That makes her a Wood Rooster.' },
]

export const CZ_HOW: { lead: string; text: string }[] = [
  { lead: 'Twelve animals, in order.', text: 'Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog, Pig, one per year, then around again.' },
  { lead: 'Five elements, two years each.', text: 'Wood, Fire, Earth, Metal, Water. A year ending in 4 or 5 is Wood, 6 or 7 Fire, 8 or 9 Earth, 0 or 1 Metal, 2 or 3 Water. The element changes at the New Year too, not on January 1.' },
  { lead: 'Sixty years, then it starts over.', text: 'Twelve animals and five elements line up the same way once every sixty years. If you are a Wood Dragon, the next Wood Dragon year comes around the year you turn sixty.' },
  { lead: 'The year is only one pillar.', text: 'Traditional Chinese astrology also gives an animal to your birth month, day and hour. This site covers the year, the one everyone knows.' },
]

export const CZ_FACES: Record<string, { name: string; slug: string; label: string }> = {
  Rat: { name: 'Scarlett Johansson', slug: 'scarlett-johansson', label: 'Wood Rat, 1984' },
  Ox: { name: 'Morgan Freeman', slug: 'morgan-freeman', label: 'Fire Ox, 1937' },
  Tiger: { name: 'Lady Gaga', slug: 'lady-gaga', label: 'Fire Tiger, 1986' },
  Rabbit: { name: 'Brad Pitt', slug: 'brad-pitt', label: 'Water Rabbit, 1963' },
  Dragon: { name: 'Keanu Reeves', slug: 'keanu-reeves', label: 'Wood Dragon, 1964' },
  Snake: { name: 'Bob Dylan', slug: 'bob-dylan', label: 'Metal Snake, 1941' },
  Horse: { name: 'Denzel Washington', slug: 'denzel-washington', label: 'Wood Horse, 1954' },
  Goat: { name: 'Nicole Kidman', slug: 'nicole-kidman', label: 'Fire Goat, 1967' },
  Monkey: { name: 'Will Smith', slug: 'will-smith', label: 'Earth Monkey, 1968' },
  Rooster: { name: 'Natalie Portman', slug: 'natalie-portman', label: 'Metal Rooster, 1981' },
  Dog: { name: 'Freddie Mercury', slug: 'freddie-mercury', label: 'Fire Dog, 1946' },
  Pig: { name: 'Elton John', slug: 'elton-john', label: 'Fire Pig, 1947' },
}
