// What a share card holds, apart from how it is drawn (lib/share/og-frame.tsx draws it). Plain .ts so
// the card builders and their tests don't load the renderer.
import type { IconName } from '@/lib/icons/paths'
import { BODY_ICON, DISC, GROUP_COLOR } from '@/lib/redesign/astro'
import { SIGNS } from '@/lib/interpretations/signs'

export type CardDisc = { color: string; icon?: IconName; text?: string; star?: boolean; caption?: string; role?: string }
export type Card = { label: string; title: string; subtitle: string; discs: CardDisc[]; ring?: boolean }

export const signDisc = (name: string, role?: string): CardDisc =>
  ({ color: GROUP_COLOR[SIGNS[name].element], icon: name.toLowerCase() as IconName, caption: name, ...(role ? { role } : {}) })
export const planetDisc = (key: string): CardDisc => ({ color: DISC[key], icon: BODY_ICON[key] })
export const isSign = (s: unknown): s is string => typeof s === 'string' && Object.prototype.hasOwnProperty.call(SIGNS, s)

export const PLAIN: Card = {
  label: 'Birth Chart Library', title: 'Birth Chart Library', subtitle: 'Free birth charts, read plainly',
  discs: [planetDisc('SUN'), planetDisc('MOON'), planetDisc('RISING')],
}
