import { autoLinkContent } from '@/lib/blog/auto-link'
import { decorate } from '@/lib/blog/lesson-decor'

const SLUG = 'the-big-three-astrology-sun-moon-rising'
const words = (html: string) => html.replace(/<[^>]+>/g, '')

test('a term in a heading is not linked; its first mention in the text is', () => {
  const out = autoLinkContent('<h2>What is a stellium?</h2><p>A stellium is a crowd. A stellium is loud.</p>')
  expect(out).toBe('<h2>What is a stellium?</h2><p>A <a href="/blog/stellium-meaning-astrology">stellium</a> is a crowd. A stellium is loud.</p>')
})

test('at most five links, and none inside a link that is already there', () => {
  const out = autoLinkContent('<p><a href="/x">Leo</a> Aries Taurus Gemini Cancer Virgo Libra Leo</p>')
  expect(out.match(/<a /g)).toHaveLength(6)
  expect(out).toContain('<a href="/x">Leo</a>')
})

test('lesson discs and tiles are added without changing the article\u2019s words', () => {
  const p = '<p>Take someone born with the Sun in Scorpio, the Moon in Cancer, and Libra rising. More.</p>'
  const list = '<ul>\n<li>The <strong>Sun</strong> a</li><li>The <strong>Moon</strong> b</li><li>The <strong>rising sign</strong> c</li></ul>'
  const html = '<h2>The Moon Sign: The Emotional Self</h2>' + list + '<ul><li>Other</li></ul>'
  const out = decorate(SLUG, html)
  expect(words(out)).toBe(words(html))
  expect(out.match(/hcoin/g)).toHaveLength(4)
  expect(out).toContain('<ul><li>Other</li></ul>')
  expect(decorate(SLUG, p)).toMatch(/^<div class="dstiles exrow">.*<\/div><p>Take someone/)
  expect(decorate('another-article', html)).toBe(html)
})

test('the birth chart lesson: tiles and discs added, every word of the article kept', () => {
  const html = '<p>The date gives the signs of the Sun.</p><p>The planets are the actors. A</p><p>The signs are the styles. B</p><p>The houses are the settings. C</p><p>Put the three layers together and D</p>'
  const out = decorate('what-is-a-birth-chart', html)
  expect(out.match(/dstiles exrow/g)).toHaveLength(2)
  expect(out.match(/class="layer"/g)).toHaveLength(3)
  expect(words(out.replace(/<div class="dstiles[\s\S]*?<\/div><\/div>/g, '').replace('<b>10</b>', ''))).toBe(words(html))
})

test('an article never links to itself', () => {
  const p = '<p>Modern astrologers read Mercury retrograde as a time to review.</p>'
  expect(autoLinkContent(p, ['Title'])).toContain('href="/blog/mercury-retrograde-meaning"')
  expect(autoLinkContent(p, ['Title', '/blog/mercury-retrograde-meaning'])).toBe(p)
})
