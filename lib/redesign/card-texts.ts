// Card bodies and the Whole Sign layer load on demand (game plan 3b, 12/11). A celebrity page ships each card's title,
// line, badges, chips and its library links (card.links, so the closed-card links stay in the HTML for crawlers), but
// not the card bodies (parts) or the Whole Sign layer. Those come from /api/card-texts/<slug> the first time a reader
// shows intent: hover, touch or focus on a card link or the Whole Sign switch, a ?card= link, or a saved Whole Sign
// choice. Personal charts and the chart tool still carry everything inline (they read card text outside a card).
// Client-safe: no server imports (the CelebView types are erased).
import type { CelebView, HouseLayer, VCard, VPart } from './celeb-view'

/** What one birth account loads on demand: every card's parts, and its Whole Sign layer when it has one. */
export interface ViewExtras { parts: Record<string, VPart[]>; ws?: HouseLayer }
/** Every account on the page: 'main' plus each alternate birth key. */
export type PageExtras = Record<string, ViewExtras>

export function takeExtras(view: CelebView): ViewExtras {
  return {
    parts: Object.fromEntries(Object.entries(view.cards).map(([k, c]) => [k, c.parts])),
    ...(view.wholeSign ? { ws: view.wholeSign } : {}),
  }
}

const leanCard = (c: VCard): VCard => {
  const links = c.parts.filter(p => p.more).map(p => p.more!)
  return { ...c, parts: [], ...(links.length ? { links } : {}) }
}

/** The view without card bodies or the Whole Sign layer, marked so the page knows to load them. */
export function leanView(view: CelebView): CelebView {
  const { wholeSign, ...rest } = view
  return {
    ...rest, lazyTexts: true, ...(wholeSign ? { hasWholeSign: true as const } : {}),
    cards: Object.fromEntries(Object.entries(view.cards).map(([k, c]) => [k, leanCard(c)])),
  }
}

export function withExtras(view: CelebView, x: ViewExtras): CelebView {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { lazyTexts: _l, hasWholeSign: _h, ...rest } = view
  return {
    ...rest,
    cards: Object.fromEntries(Object.entries(view.cards).map(([k, c]) => {
      if (!x.parts[k]) return [k, c]
      const { links: _k, ...card } = c // eslint-disable-line @typescript-eslint/no-unused-vars
      return [k, { ...card, parts: x.parts[k] }]
    })),
    ...(x.ws ? { wholeSign: x.ws } : {}),
  }
}
