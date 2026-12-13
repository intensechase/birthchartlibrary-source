// Client-safe. First sentence of the card text written for this exact sign (the same text the card opens to), so the
// two never disagree. A sentence ends at . ! or ?, not at an ellipsis, which is the site's voice pause mid sentence.
// Moved from components/redesign/CelebPage.tsx on 12/13 so the saved-chart server code can use it too.
import type { CelebView } from './celeb-view'

export function signLine(view: CelebView, card: string, sign: string): string {
  const part = view.cards[card]?.parts.find(p => p.sign === sign)
  const first = (part?.text ?? '').split(/\n+/)[0]
  const m = first.match(/^.*?[^.][.!?](?=\s|$)/)
  return (m ? m[0] : first).trim()
}
