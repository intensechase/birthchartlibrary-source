import { decorate } from '@/lib/blog/lesson-decor'

const SLUG = 'birth-chart-vs-horoscope'
// The article as it stood on 1/1/2027.
const ARTICLE = `<p>The two words get used as if they meant the same thing, and historically they did. "Horoscope" comes from the Greek horoskopos, "hour watcher," the name for the degree rising on the eastern horizon at a given moment. From there it came to mean the whole chart cast for that moment. An astrologer three hundred years ago who said "your horoscope" meant your birth chart.</p>

<p>The meaning most people know now, a short forecast printed under each Sun sign, is modern. Sun sign columns became common in newspapers in the 1930s and spread from there to magazines, websites, and apps.</p>

<p>So today there are two different things sharing one word.</p>

<p>A birth chart is a fixed map. It is calculated once, for the date, time, and place of birth, and it never changes. It records the sign and degree of the Sun, the Moon, and each planet, and, if the birth time is known, the rising sign and the twelve houses.</p>

<p>A horoscope, in the column sense, is a forecast. It looks at where the planets are moving now and says something about what that might mean for people born under a given sign. The sky moves every day, so the column changes every day. A useful way to hold the difference: the birth chart describes the landscape; the column describes the weather passing over it.</p>

<h2>What a Sun sign column can know</h2>

<p>A column writer knows the real sky for the day: which sign the Moon is in, which planets are retrograde, when a planet changes sign, when an eclipse falls. That part can be accurate. They also know one fact about every reader of that paragraph: the Sun was somewhere in a 30 degree slice of the zodiac when that reader was born.</p>

<h2>What a Sun sign column can't know</h2>

<p>It can't know your Moon sign, your rising sign, your houses, or the degree of anything in your chart. That last one matters more than it sounds. Say the column announces that Mars has entered Leo and Leos should feel a jolt of energy. Mars meets a Sun at 2 degrees Leo within days of entering the sign, but it reaches a Sun at 28 degrees Leo weeks later. Same paragraph, same week, very different timing for two people who both "are Leos."</p>

<p>It also can't see the rest of your chart. If Mars in Leo happens to be crossing your Moon, your Venus, or the top of your chart, that is invisible to a writer working only from your birthday. And a reader born on the day the Sun changed signs may be reading the wrong column entirely, since the change date shifts a little from year to year.</p>

<p>None of this makes a column worthless. It is a light read about the general sky, written for a twelfth of everyone at once. It just can't be personal, by design.</p>

<h2>What a personal forecast needs</h2>

<p>A forecast that actually refers to you starts from your birth chart and compares today's planet positions against your own planets, by degree. Instead of "Leos may feel restless," it can say "the Moon is passing your natal Venus today." On Birth Chart Library you can do this by hand: <a href="/sky">the sky now</a> lists today's positions, and <a href="/birth-chart">your birth chart</a> lists yours.</p>

<p>The order matters. The chart comes first, because everything else, daily transits, compatibility, the timing of a Saturn return, is measured against it. You can <a href="/birth-chart">start yours here</a>. If you want to see how astrologers read the moving sky against a chart, <a href="/blog/how-to-read-transits">How to Read Transits</a> covers the method.</p>`
const words = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('lesson 2, birth chart vs horoscope', () => {
  const out = decorate(SLUG, ARTICLE)
  it('puts every disc and picture in place', () => {
    expect(out.match(/<p class="layer">/g)).toHaveLength(4)
    for (const bit of ['orpair', 'chtwo', 'skmine']) expect(out).toContain(bit)
  })
  it('keeps every sentence of the article, in order', () => {
    const text = words(out)
    let from = 0
    for (const s of words(ARTICLE).split(/(?<=\.)\s/)) {
      const i = text.indexOf(s, from)
      expect([s, i >= 0]).toEqual([s, true])
      from = i
    }
  })
})
