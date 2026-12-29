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
