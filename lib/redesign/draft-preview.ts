// LOCAL PREVIEW ONLY (writing refresh, owner 12/15). Used by the dev-only pages /dev-owner and /dev-chart.
// Planet-session drafts (drafts/interpretations/<planet>-voice.json) come in through lib/content/read.ts in
// `next dev`. This builds a chart view with them on (parts they fill get " (draft)" on their heading) or,
// with ?drafts=0, from live database text only.
import { withoutDrafts, isDraftText } from '@/lib/content/read'

export async function buildPreviewView<T extends { cards?: any; wholeSign?: { cards?: any } | null }>(
  query: Record<string, any>, build: () => Promise<T>,
): Promise<T> {
  if (query.drafts === '0') return withoutDrafts(build)
  const view = await build()
  const mark = (cards: any) => {
    for (const c of Object.values<any>(cards || {})) for (const p of c?.parts || []) {
      if (isDraftText(p.text) && !/ \(draft\)$/.test(String(p.head))) p.head = `${p.head} (draft)`
    }
  }
  mark(view.cards); mark(view.wholeSign?.cards)
  return view
}
