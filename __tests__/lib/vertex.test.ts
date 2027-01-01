import { LINES, VERTEX, sky } from '@/lib/vertex'
import { decorate } from '@/lib/blog/lesson-decor'

const SLUG = 'the-vertex-fated-encounters'
// The article as it stood on 1/1/2027.
const ARTICLE = `<p>The Vertex is a calculated point, not a planet. It sits where the ecliptic (the band the zodiac is measured along) crosses the prime vertical in the west. The prime vertical is a great circle in the sky that runs from the due east point on the horizon, straight up through the point overhead, and down to the due west point. Where the ecliptic cuts that circle on the western side is the Vertex. The point exactly opposite it, on the eastern side, is the Antivertex.</p>

<p>The idea was developed in the mid 20th century by the astrologers L. Edward Johndro and Charles Jayne. Some astrologers call the Vertex a "third angle," alongside the Ascendant and the Midheaven, because like them it comes from where the zodiac meets a fixed circle of the local sky.</p>

<p>That also means the Vertex depends completely on birth time and place. It moves through the zodiac about as fast as the Ascendant does, so a chart without a birth time has no Vertex.</p>

<p>Where it falls. Because it lies on the western side of the sky, the Vertex is usually found in the 5th, 6th, 7th, or 8th house. Near the edges of that range it can occasionally fall in the 4th or the 9th. It never falls in the 10th.</p>

<p>How astrologers read it. The Vertex is associated with encounters and events that seem to arrive from outside: meetings and circumstances that feel, to the person living them, as if they were meant to happen. Where the Ascendant is read as how a person meets the world, the Vertex is read as where the world comes to meet them. That is an interpretation, not a mechanism, and astrologers who use it treat it as a minor point.</p>

<p>The sign is read as the tone of those encounters. A Vertex in Scorpio is linked with meetings that carry depth and intensity. In Gemini it is linked with people who change the way someone thinks or talks. In Capricorn it is read in terms of encounters with authority, structure, and responsibility.</p>

<p>The house is read as the setting. A 7th house Vertex ties the point to partnership and one on one relationships. A 5th house Vertex is linked with romance, children, and creative work. A 6th house Vertex points to daily work, coworkers, and routines, the setting where a significant encounter might happen in an ordinary week. An 8th house Vertex is read through shared resources, intimacy, and crisis.</p>

<p>Astrologers also note when a planet sits close to the Vertex, within a degree or two. That planet is read as coloring the kind of encounter the point describes: Venus with affection, Saturn with duty or a serious, lasting tie, Uranus with surprise.</p>

<p>The Vertex is a refinement, best added after the Sun, Moon, rising sign, and planets are understood. It has a clear geometric definition and a modern interpretive tradition behind it, but it is one detail in a chart, not a map of who a person is going to meet.</p>`
const words = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('lesson 33, the Vertex', () => {
  it('puts his Vertex on the overhead arch, in the west, above the ground', () => {
    const [east, north, up] = sky(VERTEX)
    expect(Math.abs(north)).toBeLessThan(0.002)
    expect(east).toBeLessThan(0)
    expect(up).toBeGreaterThan(0)
    expect(LINES).toHaveLength(12)
  })
  it('puts every heading, disc, and picture in place', () => {
    const out = decorate(SLUG, ARTICLE)
    expect(out.match(/<h2/g)).toHaveLength(3)
    expect(out.match(/<p class="layer">/g)).toHaveLength(9)
    for (const bit of ['vxarch', 'vxways', 'fathree', 'fatwo']) expect(out).toContain(bit)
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
    const linked = ARTICLE.replace('In Gemini it', 'In <a href="/zodiac-signs/gemini">Gemini</a> it')
    expect(decorate(SLUG, linked).match(/<p class="layer">/g)).toHaveLength(9)
  })
})
