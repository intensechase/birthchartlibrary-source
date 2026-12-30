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

// "What is a birth chart?": Frida Kahlo's date, time, and place (the picture's own example), a disc and a bold first
// sentence on each of the three layers, and tiles above the Venus example.
const row = (cells: [string, string, string][]) => `<div class="dstiles exrow">${cells.map(([role, name, k]) =>
  `<div class="dstile" style="--k:${k}"><small class="role">${role}</small><b>${name}</b></div>`).join('')}</div>`
const disc = (color: string, inside: string) => `<span class="hcoin" style="background:${color}" aria-hidden="true">${inside}</span>`
const icon = (id: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id}"></use></svg>`
const LAYER: Record<string, string> = {
  planets: disc(DISC.SUN, icon('sun')), signs: disc(GROUP_COLOR.Fire, icon('leo')), houses: disc('#9AA8FF', '<b>10</b>'),
}
const LILAC = '#C3CBFF'

function birthChart(html: string): string {
  return html
    .replace(/<p>(?=The date gives the signs)/, row([['Frida\u2019s date', 'July 6, 1907', LILAC], ['Frida\u2019s time', '8:30 a.m.', LILAC], ['Frida\u2019s place', 'Coyoac\u00e1n, Mexico', LILAC]]) + '<p>')
    .replace(/<p>(The (planets|signs|houses) are the (?:actors|styles|settings)\.)/g, (_m, line: string, k: string) => `<p class="layer">${LAYER[k]}<strong>${line}</strong>`)
    .replace(/<p>(?=Put the three layers together)/, row([['Planet', 'Venus', DISC.VENUS], ['Sign', 'Taurus', GROUP_COLOR.Earth], ['House', '10th', '#9AA8FF']]) + '<p>')
}

// "No birth time?": what a rough time still gives you, next to the paragraph about family memory.
function noTime(html: string): string {
  return html
    .replace('<h2>What you can still read', `<h2 class="coined">${disc(DISC.MERCURY, icon('mercury'))}What you can still read`)
    .replace('<h2>How to find your birth time', `<h2 class="coined">${coin('Rising')}How to find your birth time`)
    .replace('<h2>What to read first', `<h2 class="coined">${LAYER.signs}What to read first`)
    .replace(/<p>(?=The Moon is the exception)/, `<p class="layer">${coin('Moon')}`)
    .replace(/<p>(?=The Moon isn.t the only case)/, `<p class="layer">${coin('Sun')}`)
    .replace(/<p>(?=Family memory is the next source)/, `<figure class="fatwo"><figcaption>If all we knew was that Frida Kahlo was born between 7 and 10 in the morning</figcaption>${row([['A rough time', '7 to 10 a.m.', LILAC], ['Rising sign', 'Leo or Virgo', LILAC]]).replace(' exrow', '')}</figure><p>`)
}

const DECOR: Record<string, (html: string) => string> = {
  'the-big-three-astrology-sun-moon-rising': bigThree,
  'what-is-a-birth-chart': birthChart,
  'what-to-do-without-birth-time': noTime,
}

/** Run last, after the automatic links, so the tiles' sign names are never turned into links. */
export const decorate = (slug: string, html: string) => (DECOR[slug] ? DECOR[slug](html) : html)
