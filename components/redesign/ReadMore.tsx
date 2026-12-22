import { useState } from 'react'
import Paras, { isList } from './Paras'

// Shows at least one full paragraph (about `lead` words, default 70) and folds the rest
// behind Read more. The folded text is still in the HTML (build list SEO guardrail).
// Chart cards pass a short lead (about three lines on a phone) so a card scans quickly.
function split(text: string, lead: number): [string[], string[]] {
  const paras = text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  const first: string[] = []
  let words = 0, i = 0
  while (i < paras.length && (i === 0 || words < lead)) { words += paras[i].split(/\s+/).length; first.push(paras[i]); i++ }
  let rest = paras.slice(i)
  // Key points and nothing else would read as the whole text: show the first paragraph under them too.
  if (first.length === 1 && isList(first[0]) && rest.length) return [[first[0], rest[0]], rest.slice(1)]
  // One long opening paragraph: break it at a sentence near the lead.
  if (first.length === 1 && words > lead * 1.85) {
    const s = first[0].split(/(?<=[.!?])\s+(?=[A-Z])/)
    let w = 0, k = 0
    while (k < s.length && w < lead) { w += s[k].split(/\s+/).length; k++ }
    if (k < s.length) { first[0] = s.slice(0, k).join(' '); rest = [s.slice(k).join(' '), ...rest] }
  }
  // Not worth a button: fold nothing when what's left is a sentence or two.
  if (rest.join(' ').split(/\s+/).filter(Boolean).length < 25) return [[...first, ...rest], []]
  return [first, rest]
}

export default function ReadMore({ text, lead = 70 }: { text: string; lead?: number }) {
  const [open, setOpen] = useState(false)
  const [first, rest] = split(text, lead)
  return (
    <>
      <div className="ex">
        <Paras paras={first} />
        {rest.length ? <div className="ex" hidden={!open}><Paras paras={rest} /></div> : null}
      </div>
      {rest.length ? <button className="rm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read more'}</button> : null}
    </>
  )
}
