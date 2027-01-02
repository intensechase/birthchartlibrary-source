// The first sentences of a bio, for the home page's chart of the day. A period after an
// initial or a short form ("No. 1", "D.C.", "Dr. Dre") doesn't end a sentence, and a cut
// never lands inside a quotation.
const SHORT_FORM = /(?:^|[\s("“'‘.])(?:[A-Z]|Jr|Sr|Dr|Mr|Mrs|Ms|St|No|Lt|Col|Gen|Sgt|Rev|vs)\.$/

const insideQuote = (s: string) =>
  (s.match(/"/g) ?? []).length % 2 === 1 || (s.match(/“/g) ?? []).length > (s.match(/”/g) ?? []).length

export function firstSentences(text: string, n = 2): string {
  const first = text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)[0] ?? ''
  const p = first.replace(/\s+/g, ' ')
  const quotesClose = !insideQuote(p) // a quotation that never closes can't hold the cut back
  let found = 0
  for (const m of p.matchAll(/[.!?]+["”’')]*(?= |$)/g)) {
    const soFar = p.slice(0, m.index! + m[0].length)
    if (SHORT_FORM.test(soFar) || (quotesClose && insideQuote(soFar))) continue
    // A lowercase word next means the sentence goes on: "Mooo!" went viral.
    if (/^ [a-z]/.test(p.slice(soFar.length))) continue
    if (++found === n) return soFar
  }
  return p
}
