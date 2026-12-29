import { DISC, ELEMENT_OF, GROUP_COLOR } from '@/lib/redesign/astro'

// Pictures inside an article lesson: discs on its headings and lists, tiles above its worked example. The words come
// from the database and are never changed here. If a heading is reworded there, its disc is simply left off.
type Role = 'Sun' | 'Moon' | 'Rising'
const COIN: Record<Role, { color: string; icon: string }> = {
  Sun: { color: DISC.SUN, icon: 'sun' }, Moon: { color: DISC.MOON, icon: 'moon' }, Rising: { color: DISC.RISING, icon: 'ascendant' },
}
const coin = (r: Role) => `<span class="hcoin" style="background:${COIN[r].color}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${COIN[r].icon}"></use></svg></span>`
const roleOf = (word: string): Role => (word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) as Role

const tiles = (signs: Record<Role, string>) => `<div class="dstiles exrow">${(Object.keys(signs) as Role[]).map(r =>
  `<div class="dstile" style="--k:${GROUP_COLOR[ELEMENT_OF[signs[r]]]}"><small class="role">${r}</small><b>${signs[r]}</b></div>`).join('')}</div>`

function bigThree(html: string): string {
  return html
    .replace(/<h2>(?=The (Sun|Moon|Rising) Sign:)/g, (_m, r: string) => `<h2 class="coined">${coin(roleOf(r))}`)
    // The two lists that go Sun, Moon, rising: each line gets its disc for a bullet.
    .replace(/<ul>([\s\S]*?)<\/ul>/g, (all, items: string) => {
      const marked = items.replace(/<li>(?=(?:The )?<strong>(Sun|Moon|Rising)\b)/gi, (_m, r: string) => `<li>${coin(roleOf(r))}`)
      return (marked.match(/hcoin/g) ?? []).length === 3 ? `<ul class="coins">${marked}</ul>` : all
    })
    .replace(/<p>(?=Take someone born with the Sun in Scorpio, the Moon in Cancer, and Libra rising)/, tiles({ Sun: 'Scorpio', Moon: 'Cancer', Rising: 'Libra' }) + '<p>')
}

const DECOR: Record<string, (html: string) => string> = { 'the-big-three-astrology-sun-moon-rising': bigThree }

/** Run last, after the automatic links, so the tiles' sign names are never turned into links. */
export const decorate = (slug: string, html: string) => (DECOR[slug] ? DECOR[slug](html) : html)
