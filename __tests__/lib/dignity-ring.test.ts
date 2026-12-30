import { DIGNITY_PLANETS, dignitySigns } from '@/lib/dignities'
import { decorate } from '@/lib/blog/lesson-decor'
import { SIGN_NAMES } from '@/lib/redesign/astro'

const ALL: readonly string[] = SIGN_NAMES
const across = (s: string) => ALL[(ALL.indexOf(s) + 6) % 12]
const slug = 'planetary-dignity-rulership-exaltation'
// The article's seven lines, as they stand in the database (12/30).
const LINES = `Sun: domicile Leo. Exalted in Aries. Detriment in Aquarius. Fall in Libra.
Moon: domicile Cancer. Exalted in <a href="/zodiac-signs/taurus">Taurus</a>. Detriment in Capricorn. Fall in Scorpio.
Mercury: domicile Gemini and Virgo. Exalted in Virgo. Detriment in Sagittarius and Pisces. Fall in Pisces.
Venus: domicile Taurus and Libra. Exalted in Pisces. Detriment in Scorpio and Aries. Fall in Virgo.
Mars: domicile Aries and Scorpio. Exalted in Capricorn. Detriment in Libra and Taurus. Fall in Cancer.
Jupiter: domicile Sagittarius and Pisces. Exalted in Cancer. Detriment in Gemini and Virgo. Fall in Capricorn.
Saturn: domicile Capricorn and Aquarius. Exalted in Libra. Detriment in Cancer and Leo. Fall in Aries.`.split('\n')

test('the weak signs are straight across from the strong ones, which is what the lines in the picture say', () => {
  for (const p of DIGNITY_PLANETS) {
    const [home, honor, detriment, fall] = dignitySigns(p)
    expect(home.map(across).sort()).toEqual([...detriment].sort())
    expect(honor.map(across)).toEqual(fall)
  }
})
test('the article\u2019s table says the same as the ring', () => {
  const html = decorate(slug, LINES.map(l => `<p>${l}</p>`).join('\n'))
  const rows = [...html.matchAll(/<tr style[\s\S]*?<\/tr>/g)].map(r => [...r[0].matchAll(/<td>([\s\S]*?)<\/td>/g)].map(c => [...c[1].matchAll(/>(\w+)</g)].map(m => m[1]).sort()))
  expect(rows).toEqual(DIGNITY_PLANETS.map(p => dignitySigns(p).map(s => [...s].sort())))
  expect(html.match(/<mark>/g)).toHaveLength(3)
  expect(html).not.toContain('Exalted in')
})
test('reworded lines stay as plain text', () => {
  const html = decorate(slug, LINES.map((l, i) => `<p>${i ? l : 'The Sun rules Leo.'}</p>`).join('\n'))
  expect(html).not.toContain('<table')
  expect(html).toContain('Saturn: domicile Capricorn')
})
