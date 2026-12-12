import { isFeaturable } from '@/lib/social-blocklist'

// What the Celebrity twins share card says (owner 12/1: design C, "Same chart as", plain link).
// Pure: takes the reader's signs and the match results already on the page, returns the card's
// words and discs, or null when there is nothing worth sharing.

export type Role = 'Sun' | 'Moon' | 'Rising'
export interface TwinsSigns { sun: string; moon: string; rising?: string }
/** One row of /api/celebrity-match results (only the fields the card needs). */
export interface TwinsMatch { name: string; big: number; shares: string[] }
export interface CardDisc { role: Role; sign: string; shared: boolean }
export interface TwinsCard { lead: string; top: string; also: string[]; discs: CardDisc[] }

// The API names the rising sign 'rising' in `shares`.
const ROLE_OF: Record<string, Role> = { Sun: 'Sun', Moon: 'Moon', rising: 'Rising' }
const bigShares = (m: TwinsMatch): Role[] => m.shares.map(s => ROLE_OF[s]).filter((r): r is Role => !!r)
const sameSet = (a: Role[], b: Role[]) => a.length === b.length && a.every(r => b.includes(r))

function lead(shared: Role[], allThree: boolean): string {
  if (allThree) return 'Same chart as'
  const words = shared.map(r => (r === 'Rising' ? 'rising' : r))
  if (words.length === 1) return `Same ${words[0] === 'rising' ? 'rising sign' : words[0]} as`
  return `Same ${words.slice(0, -1).join(', ')} and ${words[words.length - 1]} as`
}

export function pickTwinsCard(signs: TwinsSigns, results: TwinsMatch[]): TwinsCard | null {
  const people = results.filter(m => m.big > 0 && isFeaturable(m.name))
  if (!people.length) return null
  const best = Math.max(...people.map(m => m.big))
  const top = people.find(m => m.big === best)!
  const shared = bigShares(top)
  // "also" only names people who share exactly the same signs, so the headline is true for them too.
  const also = people.filter(m => m !== top && m.big === best && sameSet(bigShares(m), shared)).slice(0, 2).map(m => m.name)
  const order: [Role, string | undefined][] = [['Sun', signs.sun], ['Moon', signs.moon], ['Rising', signs.rising]]
  const discs = order.filter(([, s]) => !!s).map(([role, sign]) => ({ role, sign: sign!, shared: shared.includes(role) }))
  return { lead: lead(shared, !!signs.rising && shared.length === 3), top: top.name, also, discs }
}

/** "also Brenda Lee and Miley Cyrus" / "also Brenda Lee" / '' */
export const alsoLine = (also: string[]) => (also.length ? `also ${also.join(' and ')}` : '')
