// The articles list (/blog): topics, short titles, and the "In the sky" rows. The dates come from the ephemeris (buildSkyNow).
import { DISC, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import type { VDisc } from '@/lib/redesign/celeb-view'
import type { SkyNow } from '@/lib/redesign/sky-now'

// `key` is the category in the database, lowercased.
export const TOPICS: { key: string; name: string; sub: string; disc: VDisc }[] = [
  { key: 'basics', name: 'The basics', sub: 'Elements, myths, and free will', disc: { color: GROUP_COLOR.Fire, mark: 'Fire' } },
  { key: 'going deeper', name: 'Planets and points', sub: 'Venus, Pluto, and the North Node', disc: { color: DISC.SATURN, icon: 'saturn' } },
  { key: 'timing', name: 'Timing', sub: 'Retrogrades, returns, and long cycles', disc: { color: DISC.MOON, icon: 'moon' } },
  { key: 'relationships', name: 'Love and two charts', sub: 'Your partner’s chart beside yours', disc: { color: DISC.VENUS, icon: 'venus' } },
  { key: 'everyday', name: 'Everyday life', sub: 'Work, rest, decisions, and journaling', disc: { color: DISC.MERCURY, icon: 'mercury' } },
  { key: 'sky calendar', name: 'Sky calendar', sub: 'Sign seasons and dates to know', disc: { color: DISC.NEPTUNE, icon: 'neptune' } },
]

/** "Mars Retrograde: When Drive Turns Inward" as a title and the line under it. Season posts all end the same way, so they get no line. */
export function splitTitle(title: string): { title: string; sub: string } {
  const i = title.indexOf(': ')
  if (i < 0) return { title, sub: '' }
  const sub = title.slice(i + 2)
  return { title: title.slice(0, i), sub: sub === 'Dates, Sky Events and Meaning' ? '' : sub }
}

export interface NowRow { href: string; title: string; sub: string }
const DATE = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' }) // UT, like the season posts

/** This sign's season, the next one, and Mercury retrograde. A season shows only when its post is for the right year. */
export function nowRows(sky: Pick<SkyNow, 'bodies' | 'events'>, articles: { slug: string; title: string }[]): NowRow[] {
  const rows: NowRow[] = []
  const change = sky.events.find(e => e.body === 'SUN' && e.kind === 'ingress')
  const sun = sky.bodies.find(b => b.id === 'SUN')
  if (change && sun) {
    const at = new Date(change.iso), began = new Date(at.getTime() - 30 * 86400000)
    const next = SIGN_NAMES[(SIGN_NAMES.indexOf(sun.sign as (typeof SIGN_NAMES)[number]) + 1) % 12]
    const add = (sign: string, year: number, sub: string) => {
      const post = articles.find(a => a.title.startsWith(`${sign} Season ${year}`))
      if (post) rows.push({ href: `/blog/${post.slug}`, title: `${sign} season`, sub })
    }
    add(sun.sign, began.getUTCFullYear(), `Now, until ${DATE.format(at)}`)
    add(next, at.getUTCFullYear(), `Starts ${DATE.format(at)}`)
  }
  const turn = sky.events.find(e => e.body === 'MERCURY' && e.kind === 'station')
  const post = articles.find(a => a.slug === 'mercury-retrograde-meaning')
  if (turn && post) {
    const on = DATE.format(new Date(turn.iso))
    rows.push({ href: `/blog/${post.slug}`, title: 'Mercury retrograde', sub: sky.bodies.find(b => b.id === 'MERCURY')?.retro ? `Now, until ${on}` : `Starts ${on}` })
  }
  return rows
}
