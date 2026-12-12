// Search description for a finished bio: real sentences from the bio itself, not the
// automatic Sun/Moon/Rising line (guide 4-writing.md, "Search result"). The first
// sentence, plus the next ones while the whole stays within MAX characters. Whole
// sentences only: never cut mid-sentence, never an ellipsis.
const MAX = 200
const MIN = 40

export function bioDescription(bio: string | null | undefined, max: number = MAX): string | null {
  if (!bio) return null
  const text = bio.replace(/\s+/g, ' ').trim()
  // A sentence ends at . ! or ? (optionally followed by a closing quote) before a space.
  const sentences = text.split(/(?<=[.!?]["”’]?)\s+(?=["“A-Z0-9])/)
  let out = ''
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s
    if (out && next.length > max) break
    out = next
    if (out.length >= max) break
  }
  return out.length >= MIN ? out : null
}
