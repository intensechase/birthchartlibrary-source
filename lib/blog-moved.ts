/**
 * Blog posts folded into the page that owns their topic (owner 12/6: "make
 * sense of the flow and limit duplication"; a bit of overlap is fine when it
 * helps, the goal is efficient organization).
 *
 * The rule: a short post (under ~800 words) whose topic already has a hub or
 * library page moves there with a permanent redirect. Long guides and posts
 * on their own topic stay on the blog and link into the hubs. One topic, one
 * main page:
 *   a sign            -> /zodiac-signs/<sign>        (12 "complete guide" posts)
 *   a rising sign     -> /rising-signs/<sign>        (12 posts; their text now lives there)
 *   rising signs      -> /rising-signs               (the complete guide's text lives there)
 *   a sign pair       -> /compatibility/<a>-and-<b>  (18 posts)
 *   Moon in a sign    -> /interpretations/moon-in-<sign> (12 posts)
 *   a planet          -> /astrology-planets/<planet> (short "in your birth chart" posts)
 *   a planet by house -> /astrology-planets/<planet> (its houses section)
 *   a house           -> /astrology-houses/<n>       (12 posts + the 7th house post)
 *
 * next.config.ts turns this into 301s; every blog list (index, home, related,
 * feed, llms.txt, search, sitemap) leaves these slugs out.
 * The rows stay in blog_articles (unpublishing is not needed) so nothing is lost.
 */
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']

const PAIRS = [
  'aries-and-leo', 'aries-and-libra', 'aries-and-sagittarius', 'cancer-and-capricorn', 'cancer-and-pisces',
  'cancer-and-scorpio', 'gemini-and-aquarius', 'gemini-and-libra', 'gemini-and-sagittarius', 'leo-and-aquarius',
  'leo-and-sagittarius', 'libra-and-aquarius', 'scorpio-and-pisces', 'taurus-and-capricorn', 'taurus-and-scorpio',
  'taurus-and-virgo', 'virgo-and-capricorn', 'virgo-and-pisces',
]

const HOUSE_POSTS: Record<string, number> = {
  'the-1st-house-identity-and-self': 1,
  'the-2nd-house-money-and-values': 2,
  'the-3rd-house-communication': 3,
  'the-4th-house-home-and-roots': 4,
  'the-5th-house-creativity-and-romance': 5,
  'the-6th-house-work-and-health': 6,
  'what-your-7th-house-says-about-relationships': 7,
  'the-8th-house-transformation-intimacy': 8,
  'the-9th-house-philosophy-and-travel': 9,
  'the-10th-house-career-and-legacy': 10,
  'the-11th-house-friends-and-community': 11,
  'the-12th-house-the-hidden-realm': 12,
  'the-12th-house-and-closing-a-chapter': 12,
}

export const BLOG_MOVED: Record<string, string> = {
  ...Object.fromEntries(SIGNS.map(s => [`${s}-the-complete-guide`, `/zodiac-signs/${s}`])),
  ...Object.fromEntries(SIGNS.map(s => [`${s}-rising-what-it-means`, `/rising-signs/${s}`])),
  'what-your-rising-sign-means': '/rising-signs',
  // Older rising-guide addresses (were blog-to-blog redirects in pages/blog/[slug].tsx).
  'what-does-your-rising-sign-mean': '/rising-signs',
  'what-is-an-ascendant': '/rising-signs',
  ...Object.fromEntries(PAIRS.map(p => [`${p}-compatibility`, `/compatibility/${p}`])),
  'zodiac-compatibility-which-signs-go-together': '/compatibility',
  ...Object.fromEntries(SIGNS.map(s => [`moon-in-${s}`, `/interpretations/moon-in-${s}`])),
  ...Object.fromEntries(['moon', 'mars', 'venus', 'jupiter', 'saturn'].map(p => [`${p}-in-the-houses`, `/astrology-planets/${p}`])),
  ...Object.fromEntries(['mars', 'venus'].map(p => [`${p}-in-every-sign`, `/astrology-planets/${p}`])),
  ...Object.fromEntries(['mercury', 'venus', 'mars', 'jupiter', 'saturn'].map(p => [`${p}-in-your-birth-chart`, `/astrology-planets/${p}`])),
  'chiron-in-astrology': '/astrology-planets/chiron',
  ...Object.fromEntries(Object.entries(HOUSE_POSTS).map(([slug, n]) => [slug, `/astrology-houses/${n}`])),
  'what-are-the-12-houses-in-astrology': '/astrology-houses',
  // Same topic as a longer post: keep the longer one.
  'sun-moon-rising-difference': '/blog/the-big-three-astrology-sun-moon-rising',
  'what-is-a-natal-chart-transit': '/blog/how-to-read-transits',
  // 2026-12-07 (learning path; same rule, owner 12/6): short posts whose topic now has a hub or a path lesson.
  ...Object.fromEntries(['rat',  'ox',  'tiger',  'rabbit',  'dragon',  'snake',  'horse',  'goat',  'monkey',  'rooster',  'dog',  'pig'].map(a => [`year-of-the-${a}-traits-and-meaning`, `/chinese-zodiac/${a}`])),
  'midheaven-career-public-reputation': '/learn/angles',
  'the-ic-your-private-foundation': '/learn/angles',
  'the-descendant-your-ideal-partner': '/learn/angles',
  'planetary-aspects-conjunctions-squares-trines': '/astrology-aspects',
  'what-is-your-sun-sign-complete-guide': '/zodiac-signs',
  'four-elements-in-astrology-fire-earth-air-water': '/zodiac-signs',
  'rising-sign-and-personal-style': '/rising-signs',
  'continuing-your-chart-journey': '/start',
  'what-does-retrograde-mean-in-astrology': '/blog/retrograde-planet-in-birth-chart',
  'mercury-retrograde-survival-guide': '/blog/mercury-retrograde-meaning',
  'new-moon-and-intentions': '/blog/moon-phases-meaning',
  'full-moon-and-release': '/blog/moon-phases-meaning',
  'moon-sign-compatibility': '/love/moon-sign-compatibility',
  // 2026-12-07: generic "Guides"/"Lifestyle" posts merged into six rewrites (drafts/learn-path/rest/fixed/guide-*).
  'astrology-as-self-discovery-tool': '/blog/astrology-and-free-will',
  'birth-chart-self-discovery-not-fortune-telling': '/blog/astrology-and-free-will',
  'building-an-astrology-practice-that-helps': '/blog/astrology-and-free-will',
  'how-to-read-your-charts-story-so-far': '/blog/how-to-do-a-year-end-chart-review',
  'how-to-read-your-chart-during-a-transition': '/blog/how-to-do-a-year-end-chart-review',
  'astrology-of-endings-and-beginnings': '/blog/how-to-do-a-year-end-chart-review',
  'astrology-and-the-art-of-rest': '/blog/astrology-and-self-care',
  'astrology-for-new-beginnings': '/blog/setting-intentions-for-the-new-year-with-astrology',
  'understanding-your-personal-year-in-astrology': '/blog/what-is-a-solar-return',
  'the-astrology-of-gratitude': '/astrology-planets/venus',
  // Scheduled for Dec 14 but repeats the synastry lesson and the partner's chart post (review 12/7).
  'the-art-of-chart-comparison': '/blog/synastry-relationship-astrology',
}

/** SQL filter: blog rows still served as blog posts. */
export const BLOG_NOT_MOVED_SQL = `slug NOT IN (${Object.keys(BLOG_MOVED).map(s => `'${s}'`).join(', ')})`

