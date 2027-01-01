import { BY_NIGHT, FORTUNE, GAP, houseOf, signOf } from '@/lib/fortune'
import { decorate } from '@/lib/blog/lesson-decor'

const SLUG = 'part-of-fortune-where-you-thrive'
// The article as it stood on 1/1/2027.
const ARTICLE = `<p>The Part of Fortune, also called the Lot of Fortune, is one of the oldest calculated points in Western astrology. Hellenistic astrologers were using it about two thousand years ago, and it stayed in use through medieval and Renaissance astrology. It is not a planet. It is a degree found by simple arithmetic from three things in the chart: the Ascendant, the Moon, and the Sun.</p>

<p>The formula is: Ascendant + Moon - Sun.</p>

<p>Another way to say the same thing: the Part of Fortune sits as far from the Ascendant as the Moon sits from the Sun, counted in the order of the signs.</p>

<p>Worked example. Someone is born with the Ascendant at 10 degrees Leo, the Moon at 5 degrees Pisces, and the Sun at 20 degrees Gemini. Convert each to degrees of the whole circle, counting from 0 Aries: Leo starts at 120, so 10 Leo is 130; Pisces starts at 330, so 5 Pisces is 335; Gemini starts at 60, so 20 Gemini is 80. Then 130 + 335 - 80 = 385. Anything over 360 wraps around, so subtract 360 to get 25. The Part of Fortune is at 25 degrees Aries.</p>

<p>Check it the other way: the Moon (335) is 255 degrees ahead of the Sun (80). Count 255 degrees forward from the Ascendant at 130 and you reach 385, which is again 25 Aries.</p>

<p>There is one historical wrinkle. Many Hellenistic astrologers reversed the formula for night births (Sun below the horizon), using Ascendant + Sun - Moon. Ptolemy used the day formula for every chart, and so did William Lilly in the 17th century. Birth Chart Library follows Ptolemy and Lilly and uses Ascendant + Moon - Sun for all charts. If another source shows your Part of Fortune in a different place and you were born at night, this is usually why.</p>

<p>Because the Ascendant moves through the whole zodiac in about a day, the Part of Fortune does too. It needs a birth time. Without one there is no Ascendant, and so no Part of Fortune.</p>

<p>How astrologers read it. Traditionally the Part of Fortune was tied to the body and to a person's material circumstances; Lilly gave it weight when judging substance and worldly condition. Modern astrologers often read it more broadly as a point of ease: the kind of activity and the area of life where things are described as coming together with less strain. It describes a quality, not an outcome, and it is never read alone.</p>

<p>The sign describes the manner. Part of Fortune in Taurus is read in terms of steadiness, the senses, and patient building. In Sagittarius it is linked with learning, travel, and wide horizons. In Virgo it points to skilled, useful work done carefully.</p>

<p>The house describes the area of life. In the 2nd house it points to possessions, resources, and what a person values, as a topic the chart emphasizes. In the 9th it is linked with study, travel, and questions of meaning. In the 1st it is tied to the body and personal presence. In the 10th it is read in terms of public role and vocation.</p>

<p>Traditional astrologers also looked at the ruler of the sign the Part of Fortune falls in. In the example above the Part is in Aries, so its ruler is Mars, and the condition and placement of Mars would be read alongside it.</p>

<p>Treat the Part of Fortune as a detail to add once the main placements are familiar. It offers a clue about where a chart describes things flowing more easily; it does not promise luck, money, or success anywhere.</p>`
const words = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('lesson 32, the Part of Fortune', () => {
  it('lands where the picture says, by both rules', () => {
    expect(Math.round(GAP)).toBe(72)
    expect([signOf(FORTUNE), houseOf(FORTUNE)]).toEqual(['Taurus', 2])
    expect([signOf(BY_NIGHT), houseOf(BY_NIGHT)]).toEqual(['Sagittarius', 10])
  })
  it('puts every heading, disc, and picture in place', () => {
    const out = decorate(SLUG, ARTICLE)
    expect(out.match(/<h2/g)).toHaveLength(3)
    expect(out.match(/<p class="layer">/g)).toHaveLength(11)
    for (const bit of ['fopair', 'exrow', 'skmine']) expect(out).toContain(bit)
  })
  it('keeps every sentence of the article, in order', () => {
    const out = words(decorate(SLUG, ARTICLE))
    let from = 0
    for (const s of words(ARTICLE).split(/(?<=\.)\s/)) {
      const i = out.indexOf(s, from)
      expect([s, i >= 0]).toEqual([s, true])
      from = i
    }
  })
  it('still marks sign names the site has turned into links', () => {
    const linked = ARTICLE.replace('In Sagittarius it', 'In <a href="/zodiac-signs/sagittarius">Sagittarius</a> it')
    expect(decorate(SLUG, linked).match(/<p class="layer">/g)).toHaveLength(11)
  })
})
