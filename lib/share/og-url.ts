// Link-preview image for a learning page: names the page, never the words (guide 9 rule 1; the words
// are looked up in lib/share/topic-card.ts). Kept apart from that module so pages don't bundle its data.
export const ogTopic = (key: string, n?: number) =>
  `https://birthchartlibrary.com/api/og/topic?k=${key}${n != null ? `&n=${n}` : ''}`

// The other cards name a record, never words: a celebrity slug, a pair, a saved chart's id, a post slug.
const OG = 'https://birthchartlibrary.com/api/og'
export const ogCeleb = (slug: string) => `${OG}/celebrity?slug=${encodeURIComponent(slug)}`
export const ogCompare = (a: string, b: string) => `${OG}/compare?pair=${encodeURIComponent(`${a}-vs-${b}`)}`
export const ogChart = (id: string, sq = false) => `${OG}/chart?id=${encodeURIComponent(id)}${sq ? '&sq=1' : ''}`
export const ogBlog = (slug: string) => `${OG}/blog?slug=${encodeURIComponent(slug)}`
// The site's own card. The number is there so phones fetch a changed picture instead of a saved one.
export const OG_HOME = `${OG}?v=2`
