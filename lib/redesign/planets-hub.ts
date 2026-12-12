// Planets hub copy (owner 12/1: main idea 1, "a chart is a sentence"; DRAFT until the owner OKs it).
// Lilly lines: Christian Astrology (1647), Book 1: Saturn ch.8 p.56-60, Jupiter ch.9 p.60-65, Mars ch.10
// p.65-68, Sun ch.11 p.68-72, Venus ch.12 p.72-75, Mercury ch.13 p.75-80, Moon and the Dragon's Head
// ch.14 p.80-84, "not Planets" ch.2 p.6-27 (docs/reference/lilly). Uranus, Neptune, Pluto, Chiron: discovery
// facts (Lilly never saw them). Examples: that planet within 3 degrees of the rising degree or the top of
// the chart (each chart's own data, checked 12/1), finished bio, AA/A time, free photo, not on the
// blocklist, none repeated from the houses or signs hubs.
import { BODY_KEYS } from '@/lib/redesign/astro'

export const PLANETS_INTRO = [
  'A chart is a sentence. The planet is who is acting, the sign is how, and the house is where. Mars in Virgo in the 6th house reads: the drive, careful and exact, at work.',
  'Learn what each planet stands for and you can read any placement on this site out loud.',
]

export const PLANETS_HOW: { lead: string; text: string }[] = [
  { lead: 'Planet, sign, house.', text: 'Every placement on this site is written in that order. The planet names the part of you, the sign gives it a manner, and the house gives it a place to happen.' },
  { lead: 'The fast ones are yours.', text: 'The Moon changes sign every two or three days. Pluto can stay in one sign for more than 20 years. The Sun, Moon, Mercury, Venus and Mars move fast enough to say something about you. Jupiter and Saturn, the social planets, are slower, and the outer planets Uranus, Neptune and Pluto say more about everyone born in the same few years.' },
  { lead: 'Seven old, three new.', text: 'For most of its history astrology used the seven bodies you can see without a telescope. Uranus was found in 1781, Neptune in 1846 and Pluto in 1930, and astrologers added each one.' },
  { lead: '“Planet” is the old word.', text: 'The Sun and Moon are not planets to an astronomer. The word comes from the Greek for wanderer, anything that moved against the fixed stars, and astrology kept it.' },
  { lead: 'Retrograde is a view from Earth.', text: 'Every planet except the Sun and Moon sometimes seems to move backward as Earth passes it or it passes Earth. Astrologers mark it with ℞ and read it as that planet working more inwardly.' },
]

export interface PlanetEntry { key: string; name: string; keys: string; line: string; note: string; example: { name: string; slug: string; text: string } }

// keys = BODY_KEYS (lib/redesign/astro.ts), the one planet one-liner list (owner 12/11: the planet pages' set won)
const ENTRIES: Omit<PlanetEntry, 'keys'>[] = [
  { key: 'SUN', name: 'Sun', line: 'The part of you that wants to be seen being itself.', note: 'The 17th-century astrologer William Lilly’s well-placed Sun is “very faithfull, keeping their promises,” with “a kind of itching desire to Rule and Sway.”',
    example: { name: 'Paul McCartney', slug: 'paul-mccartney', text: 'Paul McCartney: Sun in Gemini in the 10th house, near the top of his chart.' } },
  { key: 'MOON', name: 'Moon', line: 'What you need to feel safe, and what you do without thinking.', note: 'Lilly calls her the nearest of all the planets to the Earth, and “never Retrograde, but always direct.”',
    example: { name: 'Olivia Rodrigo', slug: 'olivia-rodrigo', text: 'Olivia Rodrigo has the Moon in Libra, less than a degree from the top of her chart.' } },
  { key: 'MERCURY', name: 'Mercury', line: 'How you think, talk, write and haggle.', note: '“The least of all the Planets,” in Lilly’s day, and never more than about 28 degrees from the Sun (27, Lilly said), so it always sits in the Sun’s sign or the one next door.',
    example: { name: 'Robin Williams', slug: 'robin-williams', text: 'Robin Williams: Mercury in Leo, at the top of his chart to within a tenth of a degree.' } },
  { key: 'VENUS', name: 'Venus', line: 'What you love, and how you go about getting it.', note: 'When she rises before the Sun, Lilly notes, the learned call her Lucifer, the morning star.',
    example: { name: 'Brendan Fraser', slug: 'brendan-fraser', text: 'Brendan Fraser was born with Venus in Capricorn less than a degree from the top of his chart.' } },
  { key: 'MARS', name: 'Mars', line: 'The push. What you fight for, and how.', note: 'Lilly’s well placed Mars is “in feats of Warre and Courage invincible.”',
    example: { name: 'LeBron James', slug: 'lebron-james', text: 'LeBron James: Mars in Pisces in the 10th house, near the top of his chart.' } },
  { key: 'JUPITER', name: 'Jupiter', line: 'More, of whatever it touches.', note: 'Lilly calls it “the greatest in appearance to our eyes of all the Planets,” then adds: apart from the Sun, Moon and Venus.',
    example: { name: 'Angelina Jolie', slug: 'angelina-jolie', text: 'Angelina Jolie has Jupiter in Aries within half a degree of the top of her chart.' } },
  { key: 'SATURN', name: 'Saturn', line: 'The rules, the clock and the bill.', note: 'Lilly found it “not very bright or glorious,” with a “Pale, Wan or Leaden, Ashy colour.” He was not wrong.',
    example: { name: 'Sean Connery', slug: 'sean-connery', text: 'Sean Connery: Saturn in Capricorn, within a degree of the point rising when he was born.' } },
  { key: 'URANUS', name: 'Uranus', line: 'The thing that breaks the pattern.', note: 'William Herschel found it in 1781, the first planet discovered with a telescope.',
    example: { name: 'Judy Garland', slug: 'judy-garland', text: 'Judy Garland had Uranus in Pisces within half a degree of the top of her chart.' } },
  { key: 'NEPTUNE', name: 'Neptune', line: 'The fog and the dream: music, film, faith, and what you can’t quite see.', note: 'Found in 1846 close to where mathematicians said it had to be, from the way it was pulling on Uranus.',
    example: { name: 'Meg Ryan', slug: 'meg-ryan', text: 'Meg Ryan: Neptune in Scorpio, sitting right on the top of her chart.' } },
  { key: 'PLUTO', name: 'Pluto', line: 'What has to end so something else can start.', note: 'Clyde Tombaugh found it in 1930. Astronomers made it a dwarf planet in 2006; astrologers kept it.',
    example: { name: 'Prince', slug: 'prince', text: 'Prince was born with Pluto in Leo two tenths of a degree from the top of his chart.' } },
  { key: 'NORTH_NODE', name: 'North Node', line: 'Not a planet but a point, where the Moon’s path crosses the Sun’s, read as the direction you grow in.', note: 'Lilly’s Head of the Dragon, “of the nature of Jupiter and Venus.” He was careful to say it is not a planet.',
    example: { name: 'Halle Berry', slug: 'halle-berry', text: 'Halle Berry: North Node in Taurus, within a degree of the point rising when she was born.' } },
  { key: 'CHIRON', name: 'Chiron', line: 'A small body between Saturn and Uranus, read as the hurt that ends up teaching.', note: 'Found by Charles Kowal in 1977, and named for the centaur who healed others but not himself.',
    example: { name: 'Billie Eilish', slug: 'billie-eilish', text: 'Billie Eilish has Chiron in Capricorn near the top of her chart.' } },
]

export const PLANET_ENTRIES: PlanetEntry[] = ENTRIES.map(e => ({ ...e, keys: BODY_KEYS[e.key] }))
