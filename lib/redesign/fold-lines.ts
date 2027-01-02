import type { CelebView } from './celeb-view'
import { BODY_NAME, BODY_ORDER, HOUSE_KEYS, TEN, ordinal } from './astro'

// One line per folded section on a celebrity page (phones, owner 1/1/2027): a real piece of this
// person's chart, so the row says something even if nobody opens it.
export const FOLDS = ['planets', 'houses', 'aspects', 'details'] as const
export type Fold = (typeof FOLDS)[number]

const list = (a: string[]) => (a.length > 2 ? a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1] : a.join(' and '))
const SLOW = new Set(['URANUS', 'NEPTUNE', 'PLUTO']) // aspects among these are shared by everyone born around then
const COUNT = ['', '', '', '', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

export function foldLines(view: Pick<CelebView, 'bodies' | 'cusps' | 'aspects' | 'groups' | 'tiles'>): Record<Fold, string> {
  // Venus and Mars first: the Sun and Moon are already at the top of the page. Never one that changed sign that day.
  const sure = ['VENUS', 'MARS', 'MERCURY', 'JUPITER', 'SATURN'].flatMap(id => view.bodies.filter(b => b.id === id && !b.alt)).slice(0, 2)
  const planets = sure.length ? `${sure.map(b => `${BODY_NAME[b.id]} in ${b.sign}`).join(', ')}, and more` : 'The sign of each one'

  // The fullest house; on a tie, the one with the Sun, then the Moon, then the first.
  let houses = 'Twelve areas of life'
  if (view.cusps) {
    const score = (ids: string[]) => ids.length * 4 + (ids.includes('SUN') ? 2 : 0) + (ids.includes('MOON') ? 1 : 0)
    const best = Array.from({ length: 12 }, (_, i) => ({ h: i + 1, ids: TEN.filter(id => view.bodies.some(b => b.id === id && b.house === i + 1)) }))
      .reduce((a, b) => (score(b.ids) > score(a.ids) ? b : a))
    if (best.ids.length) houses = `${best.ids.length > 3 ? `${COUNT[best.ids.length]} planets` : list(best.ids.map(id => BODY_NAME[id]))} in the ${ordinal(best.h)}, ${HOUSE_KEYS[best.h].split(',')[0]}`
  }

  const n = view.aspects.length
  const close = view.aspects.filter(x => !x.loose && !(SLOW.has(x.a) && SLOW.has(x.b))).sort((a, b) => a.orb - b.orb || BODY_ORDER.indexOf(a.a as never) - BODY_ORDER.indexOf(b.a as never))[0]
  const named = close && `${BODY_NAME[close.a]} ${close.type} ${BODY_NAME[close.b]}`
  const aspects = !n ? 'None in this chart' : named ? (n === 1 ? named : `${n}, the closest is ${named}`) : `${n} between the planets`

  // "Mostly water" only when one element clearly leads, whatever the birth time.
  const els = [...(view.groups.find(g => g.name === 'Elements')?.members ?? [])].sort((a, b) => b.n - a.n)
  const top = els.length > 1 && els[0].status === 'dominant' && els.slice(1).every(m => m.max < els[0].n) ? `mostly ${els[0].m.toLowerCase()}` : ''
  const phase = view.tiles.find(t => t.label === 'Moon phase')?.value
  const det = [top, phase ? `born in the ${phase}` : ''].filter(Boolean).join(', ')
  return { planets, houses, aspects, details: det ? det.charAt(0).toUpperCase() + det.slice(1) : 'Elements, numerology, and more' }
}
