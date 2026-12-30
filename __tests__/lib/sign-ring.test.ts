import { ELEMENT_OF, MODE_OF, SIGN_NAMES } from '@/lib/redesign/astro'
import { SIGN_ENTRIES } from '@/lib/redesign/signs-hub'
import { RING_ELEMENTS, RING_MODES, RING_SIGNS, elementIndex, modeIndex, signAt, signUnder } from '@/lib/sign-ring'
import { decorate } from '@/lib/blog/lesson-decor'

test('each element and mode meet at one sign, and all twelve come up once', () => {
  const seen = RING_ELEMENTS.flatMap((e, i) => RING_MODES.map((m, j) => {
    const s = SIGN_NAMES[signAt(i, j)]
    expect([ELEMENT_OF[s], MODE_OF[s]]).toEqual([e, m.key])
    return s
  }))
  expect(new Set(seen).size).toBe(12)
  SIGN_NAMES.forEach((s, i) => expect(signAt(elementIndex(s), modeIndex(s))).toBe(i))
})

test('the ring says the same line as the list of twelve on /zodiac-signs', () => {
  SIGN_ENTRIES.forEach((s, i) => expect(s.line.endsWith(` ${RING_SIGNS[i].line}`)).toBe(true))
})

test('a tap lands on the sign under it, or on the nearest one of the element', () => {
  SIGN_NAMES.forEach((_, i) => { expect(signUnder(i * 30 + 1)).toBe(i); expect(signUnder(i * 30 + 29 - 360)).toBe(i) })
  expect(signUnder(45, 0)).toBe(0)     // Taurus on the fire page: Aries is nearer than Leo
  expect(signUnder(345, 0)).toBe(0)    // Pisces: around the end of the zodiac to Aries
  expect(signUnder(135, 0)).toBe(4)
})

test('all four kinds of sign heading become the same heading and tiles', () => {
  const head = (slug: string, html: string) => decorate(slug, html)
  const parts = [
    head('fire-signs-aries-leo-sagittarius', '<p>Leo: July 23 to August 22. Fixed fire. Ruled by the Sun.</p><p>x</p>'),
    head('air-signs-gemini-libra-aquarius', '<h2>Libra</h2>\n<p>Dates: September 23 to October 22. Modality: cardinal. Ruler: Venus.</p><p>x</p>'),
    head('water-signs-cancer-scorpio-pisces', '<h2>Pisces (February 19 to March 20), mutable water</h2><p>x</p>'),
    head('earth-signs-taurus-virgo-capricorn', '<p>Taurus, April 20 to May 20, is fixed earth, ruled by Venus.</p>'),
  ]
  parts.forEach(h => { expect(h.match(/<h2 class="coined">/g)).toHaveLength(1); expect(h.match(/class="dstile"/g)).toHaveLength(3) })
  expect(parts[3]).toContain('is fixed earth, ruled by Venus.')
})
