// SERVER ONLY. A library chart's page view, split so the page stays light (owner 12/30: fast on phones). The page gets the lean view;
// the card texts follow from /api/card-texts/library/<slug> at the reader's first touch. Written profiles keep their texts in the page
// for search engines (12/21); these pages are noindex, so they don't need to.
// The last charts built stay in memory, so the texts and a refresh cost nothing. Callers look the person up first, every time: closing a
// batch still takes effect at once.
import { buildLibraryView, type LibraryPerson } from '@/lib/library-charts'
import { leanView, takeExtras, type PageExtras } from '@/lib/redesign/card-texts'
import { versionOf } from '@/lib/redesign/card-texts-version'
import type { CelebView } from '@/lib/redesign/celeb-view'

export interface LibraryView { view: CelebView; texts: PageExtras; v: string }
const MAX = 100, TTL = 60 * 60 * 1000 // an hour, like the readings themselves (lib/content/read.ts)
// One memory for the page and the API: Next builds them as separate modules.
const g = globalThis as { __bclLibraryViews?: Map<string, { at: number; built: Promise<LibraryView> }> }
const memo = (g.__bclLibraryViews ??= new Map())

/** Already built within the hour, or null. */
export function rememberedView(slug: string): Promise<LibraryView> | null {
  const hit = memo.get(slug)
  return hit && Date.now() - hit.at < TTL ? hit.built : null
}

export function libraryView(p: LibraryPerson): Promise<LibraryView> {
  const hit = rememberedView(p.slug)
  if (hit) return hit
  const built = buildLibraryView(p).then(full => {
    const texts = { main: takeExtras(full) }
    return { view: leanView(full), texts, v: versionOf(texts) }
  })
  memo.delete(p.slug)
  if (memo.size >= MAX) memo.delete(memo.keys().next().value as string) // oldest first
  memo.set(p.slug, { at: Date.now(), built })
  built.catch(() => memo.delete(p.slug)) // never keep a failed build
  return built
}
