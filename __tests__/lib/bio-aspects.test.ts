import { aspectClaims, aspectProblems, astroTerms, factsProblems, leadNamesChart } from '@/lib/bio-aspects'

const at = (n: number) => ({ start: n, end: n, retroStart: false, retroEnd: false })
const pairs = (t: string) => aspectClaims(t).claims.map(c => `${c.a} ${c.type} ${c.b}`)

describe('aspect claims in a bio', () => {
  it('reads the ways bios word them', () => {
    expect(pairs('Uranus sits in Sagittarius, conjunct Neptune in Capricorn.')).toEqual(['Uranus conjunction Neptune'])
    expect(pairs('Neptune, the planet of images, closely squares both Venus and Mars.')).toEqual(['Neptune square Venus', 'Neptune square Mars'])
    expect(pairs('Mercury and Jupiter conjunct the Sun in Pisces.')).toEqual(['Mercury conjunction Sun', 'Jupiter conjunction Sun'])
    expect(pairs('Mercury, the planet of speech, is in Capricorn, and it stands directly opposite Mars.')).toEqual(['Mercury opposition Mars'])
  })
  it('keeps the subject when one sentence lists several aspects', () => {
    expect(pairs('Venus, the planet of taste and charm, makes a sextile to Jupiter and a trine to Neptune.')).toEqual(['Venus sextile Jupiter', 'Venus trine Neptune'])
    expect(pairs('Venus makes a square, a tense ninety degree angle, to Jupiter, and an opposition to Uranus.')).toContain('Venus opposition Uranus')
    expect(pairs('The Sun is conjunct Mercury, which squares Mars.')).toEqual(['Sun conjunction Mercury', 'Mercury square Mars'])
  })
  it('hands over what it cannot read, and ignores plain definitions', () => {
    expect(aspectClaims('Saturn makes a trine to that pair in Aries.')).toEqual({ claims: [], unread: ['Saturn makes a trine to that pair in Aries'] })
    expect(aspectClaims('A trine is an easy angle.')).toEqual({ claims: [], unread: [] })
  })
  it('fails the wrong claim that was live, passes a right one', () => {
    const spans = { URANUS: at(257.1), NEPTUNE: at(272.7), VENUS: at(4), MARS: at(3.1) }
    expect(aspectProblems('Uranus sits in Sagittarius, conjunct Neptune in Capricorn.', spans).problems).toEqual(['claims Uranus conjunction Neptune, but they are 15.6 degrees apart'])
    expect(aspectProblems('Neptune squares Venus and Mars.', spans).problems).toEqual([])
  })
  it('with no birth time, needs the aspect all day', () => {
    const moon = { ...at(0), start: 5, end: 18 }
    expect(aspectProblems('The Moon is conjunct Mars.', { MOON: moon, MARS: at(3) }).problems).toHaveLength(1)
  })
})

describe('the reader first rules', () => {
  it('counts terms, wants the chart in the lead, and wants sources', () => {
    expect(astroTerms('A square and a trine in the 7th house.')).toEqual(['trine', 'square', 'house'])
    expect(leadNamesChart('He swam.\n\nHis Moon is in Virgo.')).toBe(false)
    expect(leadNamesChart('His Moon is in Virgo.\n\nHe swam.')).toBe(true)
    expect(factsProblems(null)).toHaveLength(1)
    expect(factsProblems({ wikipedia: 'x', licensed_file: 'x', facts: [{ fact: 'a', source_url: 'https://a.b', checked: '2026-12-29' }] })).toEqual([])
  })
})
