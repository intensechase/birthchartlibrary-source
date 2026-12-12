import { profileTitle, profileDescription, TITLE_MAX } from '@/lib/profile-meta'

const base = { name: 'Rafael Nadal', sunSign: 'Gemini', moonSign: 'Taurus', risingSign: 'Scorpio', birthDate: '1986-06-03', birthCity: 'Manacor, Spain', bio: null, hasBirthTime: true }

describe('profileTitle', () => {
  it('adds "Zodiac Sign" when the title still fits', () => {
    const t = profileTitle({ ...base, name: 'Flea', risingSign: null, hasBirthTime: false })
    expect(t).toBe('Flea Zodiac Sign & Birth Chart: Gemini Sun, Taurus Moon')
    expect(t.length).toBeLessThanOrEqual(TITLE_MAX)
  })
  it('drops "Zodiac Sign" before the signs when it is too long', () => {
    expect(profileTitle(base)).toBe('Rafael Nadal Birth Chart: Gemini Sun, Taurus Moon, Scorpio Rising')
  })
  it('falls back to the birth date when no sign is known', () => {
    expect(profileTitle({ ...base, name: 'Selena Gomez', sunSign: null, moonSign: null, risingSign: null, birthDate: '1992-07-22' }))
      .toBe('Selena Gomez Birth Chart: Born July 22, 1992')
  })
  it('never writes "Natal Chart" or "Astrology Profile"', () => {
    expect(profileTitle({ ...base, sunSign: null, moonSign: null, risingSign: null, birthDate: null })).toBe('Rafael Nadal Birth Chart')
  })
})

describe('profileDescription', () => {
  it('leads with the signs, then the bio hook', () => {
    const d = profileDescription({ ...base, bio: 'Rafael Nadal won the French Open 14 times, a record, among his 22 Grand Slam singles titles.' })
    expect(d).toBe("Rafael Nadal's birth chart: Gemini Sun, Taurus Moon, Scorpio rising, from a recorded birth time. Rafael Nadal won the French Open 14 times, a record, among his 22 Grand Slam singles titles.")
  })
  it('handles names ending in s', () => {
    expect(profileDescription({ ...base, name: 'James Jones', risingSign: null, hasBirthTime: false })).toMatch(/^James Jones' birth chart: Gemini Sun, Taurus Moon\. /)
  })
  it('uses date and place when no sign is known, and a plain line without a bio', () => {
    expect(profileDescription({ ...base, sunSign: null, moonSign: null, risingSign: null }))
      .toBe("Rafael Nadal's birth chart, born June 3, 1986 in Manacor, Spain. Every planet, house and aspect, with what each one means.")
  })
})
