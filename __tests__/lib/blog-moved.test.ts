import { BLOG_MOVED, BLOG_NOT_MOVED_SQL } from '@/lib/blog-moved'

describe('blog posts folded into hubs', () => {
  it('never redirects to another moved post (no chains, no loops)', () => {
    for (const [slug, dest] of Object.entries(BLOG_MOVED)) {
      expect(dest).toMatch(/^\/[a-z0-9/-]*$/)
      expect(dest).not.toBe(`/blog/${slug}`)
      if (dest.startsWith('/blog/')) expect(BLOG_MOVED[dest.slice(6)]).toBeUndefined()
    }
  })
  it('sends each family to its hub', () => {
    expect(BLOG_MOVED['aries-the-complete-guide']).toBe('/zodiac-signs/aries')
    expect(BLOG_MOVED['leo-rising-what-it-means']).toBe('/rising-signs/leo')
    expect(BLOG_MOVED['what-your-rising-sign-means']).toBe('/rising-signs')
    expect(BLOG_MOVED['cancer-and-capricorn-compatibility']).toBe('/compatibility/cancer-and-capricorn')
    expect(BLOG_MOVED['moon-in-pisces']).toBe('/interpretations/moon-in-pisces')
    expect(BLOG_MOVED['the-12th-house-the-hidden-realm']).toBe('/astrology-houses/12')
  })
  it('keeps the long guides on the blog', () => {
    for (const slug of ['the-big-three-astrology-sun-moon-rising', 'how-to-read-transits', 'pluto-in-your-birth-chart', 'chiron-in-every-sign-wound-and-gift', 'what-your-moon-sign-says-about-your-emotional-life', 'your-7th-house-ruler']) {
      expect(BLOG_MOVED[slug]).toBeUndefined()
    }
  })
  it('builds a SQL filter of plain slugs', () => {
    expect(BLOG_NOT_MOVED_SQL).toMatch(/^slug NOT IN \('[a-z0-9-]+'(, '[a-z0-9-]+')*\)$/)
  })
})
