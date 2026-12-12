/**
 * The opening of a library entry, for the folds on sign, planet and house
 * pages. The full text lives only on its /interpretations page: every entry
 * used to be printed in full in three places (12/6 review: 288 entries x 3),
 * which reads to search engines as duplicate pages, and the full dictionaries
 * shipped to every learning page as a 195 KB script.
 *
 * Whole sentences from the first paragraph, up to about `maxWords`. Always at
 * least one sentence; a single overlong sentence is cut at a word, with an
 * ellipsis. Call it in getStaticProps so the dictionaries stay on the server.
 */
export function teaser(text: string, maxWords = 45, minWords = 15): string {
  const words = (s: string) => s.split(' ').length
  let out = ''
  // A punchline opener ("Surface affection doesn't count.") is too thin on
  // its own: below minWords, keep reading into the next paragraph.
  for (const para of text.trim().split(/\n\s*\n/)) {
    if (out && words(out) >= minWords) break
    for (const s of para.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=["“A-Z])/)) {
      if (out && words(out) >= minWords && words(out) + words(s) > maxWords) break
      out = out ? `${out} ${s}` : s
    }
  }
  if (words(out) > maxWords * 1.5) out = `${out.split(' ').slice(0, maxWords).join(' ').replace(/[,;:.\s]+$/, '')}…`
  return out
}
