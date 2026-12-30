import { DISC, ELEMENT_OF, GROUP_COLOR, MODE_OF } from '@/lib/redesign/astro'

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
    .replace(/<p>(?=The Cancer Moon describes)/, `<p class="layer">${coin('Moon')}`)
    .replace(/<p>(?=Libra rising describes)/, `<p class="layer">${coin('Rising')}`)
    // The chart ruler's example is Taurus rising, so Venus.
    .replace(/<p>(?=The planet that rules the rising sign)/, `<p class="layer">${disc(DISC.VENUS, icon('venus'))}`)
    .replace(/<p>(?=Your birth time is usually on)/, `<p class="layer">${coin('Rising')}`)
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

// Headings for lesson 1, whose article has none (owner 12/29, on localhost first).
const heading = (at: string, h: string) => [new RegExp(`<p>(?=${at})`), `<h2>${h}</h2><p>`] as const
const HEADINGS = [
  heading('The chart is built from three pieces', 'What a chart is made from'),
  heading('Without a birth time there is no rising sign', 'Why the birth time matters'),
  heading('A chart has three layers', 'Planets, signs, and houses'),
  heading('A birth chart describes; it does not decide', 'What it can tell you'),
]

function birthChart(html: string): string {
  return HEADINGS.reduce((h, [at, node]) => h.replace(at, node), html)
    .replace(/<p>(?=The date gives the signs)/, row([['Frida\u2019s date', 'July 6, 1907', LILAC], ['Frida\u2019s time', '8:30 a.m.', LILAC], ['Frida\u2019s place', 'Coyoac\u00e1n, Mexico', LILAC]]) + '<p>')
    .replace(/<p>(The (planets|signs|houses) are the (?:actors|styles|settings)\.)/g, (_m, line: string, k: string) => `<p class="layer">${LAYER[k]}<strong>${line}</strong>`)
    .replace(/<p>(?=The time and the place work together)/, `<p class="layer">${coin('Rising')}`)
    .replace(/<p>(?=Put the three layers together)/, row([['Planet', 'Venus', DISC.VENUS], ['Sign', 'Taurus', GROUP_COLOR.Earth], ['House', '10th', '#9AA8FF']]) + '<p>')
}

// "No birth time?": what a rough time still gives you, next to the paragraph about family memory.
function noTime(html: string): string {
  return html
    .replace(/<p>(?=For an untimed chart)/, `<p class="layer">${coin('Rising')}`)
    // Her three quick planets, from lib/birth-sky.ts (126.33, 84.34, 283.39 degrees).
    .replace(/<p>(?=In the meantime, read the planets by sign)/, `<figure class="fathree"><figcaption>Three of Frida Kahlo\u2019s, with no birth time needed</figcaption>${row([['Mercury', 'Leo', GROUP_COLOR.Fire], ['Venus', 'Gemini', GROUP_COLOR.Air], ['Mars', 'Capricorn', GROUP_COLOR.Earth]])}</figure><p>`)
    .replace(/<p>(?=The Moon is the exception)/, `<p class="layer">${coin('Moon')}`)
    .replace(/<p>(?=The Moon isn.t the only case)/, `<p class="layer">${coin('Sun')}`)
    .replace(/<p>(?=Family memory is the next source)/, `<figure class="fatwo"><figcaption>If all we knew was that Frida Kahlo was born between 7 and 10 in the morning</figcaption>${row([['A rough time', '7 to 10 a.m.', LILAC], ['Rising sign', 'Leo or Virgo', LILAC]]).replace(' exrow', '')}</figure><p>`)
}

// Lessons 5 to 9, under the zodiac ring (owner 12/29). The four element lessons are one set: every sign gets the same
// heading and the same three tiles. Long paragraphs are shown as two; no words change.
const signCoin = (s: string) => `<span class="hcoin" style="background:${GROUP_COLOR[ELEMENT_OF[s]]}" aria-hidden="true">${icon(s.toLowerCase())}</span>`
const SIGN_TILES: Record<string, [string, string, string]> = {
  Aries: ['Mar 21 to Apr 19', 'Mars', ''], Leo: ['Jul 23 to Aug 22', 'Sun', ''], Sagittarius: ['Nov 22 to Dec 21', 'Jupiter', ''],
  Taurus: ['Apr 20 to May 20', 'Venus', ''], Virgo: ['Aug 23 to Sep 22', 'Mercury', ''], Capricorn: ['Dec 22 to Jan 19', 'Saturn', ''],
  Gemini: ['May 21 to Jun 20', 'Mercury', ''], Libra: ['Sep 23 to Oct 22', 'Venus', ''], Aquarius: ['Jan 20 to Feb 18', 'Uranus', 'and Saturn'],
  Cancer: ['Jun 21 to Jul 22', 'Moon', ''], Scorpio: ['Oct 23 to Nov 21', 'Pluto', 'and Mars'], Pisces: ['Feb 19 to Mar 20', 'Neptune', 'and Jupiter'],
}
const DOES: Record<string, string> = { Cardinal: 'it starts', Fixed: 'it holds', Mutable: 'it adapts' }
function signHead(s: string): string {
  const [dates, ruler, also] = SIGN_TILES[s], tile = (role: string, name: string, k: string, note = '') =>
    `<div class="dstile" style="--k:${k}"><small class="role">${role}</small><b>${name}</b>${note ? `<small>${note}</small>` : ''}</div>`
  return `<h2 class="coined">${signCoin(s)}${s}</h2><div class="dstiles exrow">${tile('Dates', dates.replace(/ (?=\d)/g, '\u00a0'), LILAC)}${tile('Moves', MODE_OF[s], LILAC, DOES[MODE_OF[s]])}${tile('Ruler', ruler, DISC[ruler.toUpperCase()], also)}</div>`
}
const NAMES = Object.keys(SIGN_TILES).join('|')
const breakAt = (html: string, words: string[]) => words.reduce((h, w) => h.replace(` ${w}`, `</p><p>${w}`), html)
const counts = (cells: [string, string][], more = '') => `<div class="dstiles exrow${more}">${cells.map(([n, v]) => `<div class="dstile" style="--k:${GROUP_COLOR[n]}"><small class="role">${n}</small><b>${v}</b></div>`).join('')}</div>`
const before = (html: string, words: string, node: string) => html.replace(new RegExp(`<p>(?=${words})`), () => `${node}<p>`)

const minis = (signs: string[]) => signs.map(signCoin).join('')
const signRow = (...signs: string[]) => `<div class="signrow">${minis(signs)}</div>`
const planet = (id: string) => disc(DISC[id], icon(id === 'RISING' ? 'ascendant' : id.toLowerCase()))
// A small disc on the paragraph that names it.
const mark = (html: string, words: string, coinHtml: string) => html.replace(new RegExp(`<p>(?=${words})`), () => `<p class="layer">${coinHtml}`)

function elementLesson(html: string): string {
  return html
    // Fire: "Aries: March 21 to April 19. Cardinal fire. Ruled by Mars." becomes the heading and tiles.
    .replace(new RegExp(`<p>(?:<strong>)?(${NAMES}):(?:</strong>)? \\w+ \\d+ to \\w+ \\d+\\. \\w+ fire\\. Ruled by [^<]*?\\.(?:</strong>)?</p>`, 'g'), (_m, s: string) => signHead(s))
    // Air: the heading is there already; its line of dates, modality, and ruler becomes the tiles.
    .replace(new RegExp(`<h2>(${NAMES})</h2>\\s*<p>(?:<strong>)?Dates:[\\s\\S]*?</p>`, 'g'), (_m, s: string) => signHead(s))
    // Water: "Pisces (February 19 to March 20), mutable water".
    .replace(new RegExp(`<h2>(${NAMES}) \\([^)]*\\), \\w+ water</h2>`, 'g'), (_m, s: string) => signHead(s))
    // Earth: no headings, and the facts are in the sentence, which stays.
    .replace(new RegExp(`<p>(?=(?:<[^>]+>)?(${NAMES})(?:</[^>]+>)?, \\w+ \\d+ to \\w+ \\d+, is )`, 'g'), (_m, s: string) => `${signHead(s)}<p>`)
    // The same break in all twelve sign sections: what the sign is, then how it's read.
    .replace(new RegExp(`([.!]) (Astrologers read (?:it|${NAMES}) as )`, 'g'), '$1</p><p>$2')
}
type Touch = (html: string) => string
const all = (...steps: Touch[]): Touch => html => steps.reduce((h, step) => step(h), html)
const put = (words: string, node: string): Touch => h => before(h, words, node)
const coinOn = (words: string, coinHtml: string): Touch => h => mark(h, words, coinHtml)
const cut = (...words: string[]): Touch => h => breakAt(h, words)
const tally = (f: number, e: number, a: number, w: number) => counts([['Fire', `${f}`], ['Earth', `${e}`], ['Air', `${a}`], ['Water', `${w}`]], ' count4')

const fire = all(elementLesson, cut('Often the gap shows up'),
  put('A quick way to tell them apart', signRow('Aries', 'Leo', 'Sagittarius')),
  coinOn('(?:<strong>)?Step 3\\.', planet('RISING')),
  put('A worked example\\.', tally(8, 3, 3, 3)),
  coinOn('Often the gap shows up', planet('MARS')))
const earth = all(elementLesson, cut('Leaving out Uranus'),
  put('One quick way to find out', tally(0, 5, 1, 1)),
  coinOn('[^<]{0,8}Earth signs are boring', signCoin('Taurus')), coinOn('[^<]{0,8}Earth signs only care', signCoin('Virgo')), coinOn('[^<]{0,8}Earth signs don', planet('MOON')))
const air = all(elementLesson, cut('That shared reflex', 'The two rulers show'),
  put('In astrological shorthand', signRow('Gemini', 'Libra', 'Aquarius')),
  put('The two rulers show', `<div class="signrow">${planet('URANUS')}${planet('SATURN')}</div>`),
  coinOn('One misunderstanding worth clearing up', planet('MOON')),
  put('If two or three of those', row([['Mercury', 'Gemini', GROUP_COLOR.Air], ['Moon', 'Gemini', GROUP_COLOR.Air], ['Rising', 'Libra', GROUP_COLOR.Air]])))
const water = all(elementLesson, cut('That leaves the Moon in'),
  put('What they share is the element', signRow('Cancer', 'Scorpio', 'Pisces')),
  put('Take someone born with the Sun', tally(2, 2, 3, 3)),
  put('That leaves the Moon in', `<div class="fatwo">${row([['Moon', 'Pisces', GROUP_COLOR.Water], ['Venus', 'Cancer', GROUP_COLOR.Water]]).replace(' exrow', '')}</div>`))

function modalities(html: string): string {
  return all(cut('Every sign has exactly one', 'Fixed: Sun, Mercury', 'The thin mutable share'),
    h => h.replace(/([.]) (Astrologers read them as )/g, '$1</p><p>$2'),
    put('Every sign has exactly one', row([['Element', 'Earth', GROUP_COLOR.Earth], ['Modality', 'Fixed', LILAC], ['Sign', 'Taurus', GROUP_COLOR.Earth]])),
    put('A worked example\\.', row([['Cardinal', '4', LILAC], ['Fixed', '10', LILAC], ['Mutable', '3', LILAC]])),
    put('Modality and element together', signRow('Scorpio', 'Sagittarius')))(html)
    .replace(/<ul>(?=\s*<li>(?:<[^>]+>)?Spring)/, '<ul class="seasons">')
    .replace(/<li>(?=(?:<[^>]+>)?(Spring|Summer|Autumn|Winter)\b)/g, (_m, s: string) =>
      `<li><span class="minis">${minis({ Spring: ['Aries', 'Taurus', 'Gemini'], Summer: ['Cancer', 'Leo', 'Virgo'], Autumn: ['Libra', 'Scorpio', 'Sagittarius'], Winter: ['Capricorn', 'Aquarius', 'Pisces'] }[s]!)}</span>`)
    .replace(/(<h2>(?:Cardinal|Fixed|Mutable): (\w+), (\w+), (\w+), (\w+)<\/h2>)/g, (_m, h: string, ...s: string[]) => `${h}${signRow(...s.slice(0, 4))}`)
}

const DECOR: Record<string, (html: string) => string> = {
  'the-big-three-astrology-sun-moon-rising': bigThree,
  'what-is-a-birth-chart': birthChart,
  'what-to-do-without-birth-time': noTime,
  'fire-signs-aries-leo-sagittarius': fire,
  'earth-signs-taurus-virgo-capricorn': earth,
  'air-signs-gemini-libra-aquarius': air,
  'water-signs-cancer-scorpio-pisces': water,
  'cardinal-fixed-mutable-modalities': modalities,
}

/** Run last, after the automatic links, so the tiles' sign names are never turned into links. */
export const decorate = (slug: string, html: string) => (DECOR[slug] ? DECOR[slug](html) : html)
