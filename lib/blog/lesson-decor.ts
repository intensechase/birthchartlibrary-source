import { DISC, ELEMENT_OF, GROUP_COLOR, MODE_OF } from '@/lib/redesign/astro'
import { MARK } from '@/lib/redesign/marks'
import { FRIDA, chartBase, wheel } from '@/lib/read-chart'
import { foldedPath } from '@/lib/mercury-sky'
import { lanes } from '@/lib/passing-sky'
import { plutoPair } from '@/lib/outer-signs'
import { northPair } from '@/lib/intercepted'
import { fridaBoth, gapPair } from '@/lib/two-zodiacs'
import { EIGHT, fourWeeks, fridaGap, moonCoin, signStarts } from '@/lib/moon-phases'
import { NORTH, SOUTH, crossings, fridaNodes, nodeAges, twoPaces } from '@/lib/north-node'
import { twoHalfways } from '@/lib/composite'
import { thirtyDays } from '@/lib/progressed-moon'
import { dial, facing, onceOrThree, sixReturns, threeCrossings } from '@/lib/life-cycle'
import { howFar, returnTimes, stays, sunSigns, threePasses, twoPlaces } from '@/lib/timing-sky'
import { closeOrWide, sharedAndOwn } from '@/lib/stellium'
import { exampleTally, fourAngles, manyOrNone, withAndWithout } from '@/lib/dominant'
import { LILAC as LILITH_LILAC, hawnLilith, symbol as lilithSymbol, twoLiliths } from '@/lib/lilith'
import { archStill, twoWays } from '@/lib/vertex'
import { SUNRISE, landAndWeather, twoLeos } from '@/lib/chart-or-horoscope'
import { CREAM, dayAndNight, symbol as fortuneSymbol } from '@/lib/fortune'
import { ariesStrip, fiveOf2027, fridaEclipse, lineUp } from '@/lib/eclipse-year'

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
export const row = (cells: [string, string, string][]) => `<div class="dstiles exrow">${cells.map(([role, name, k]) =>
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
export const signCoin = (s: string) => `<span class="hcoin" style="background:${GROUP_COLOR[ELEMENT_OF[s]]}" aria-hidden="true">${icon(s.toLowerCase())}</span>`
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
export const planet = (id: string) => disc(DISC[id], icon(id === 'RISING' ? 'ascendant' : id.toLowerCase()))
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

// Lesson 18, "How to read your birth chart" (owner picked version B, 12/29): its ten steps fold, each with Frida Kahlo's
// chart lit for that step (lib/read-chart.ts). The whole text stays in the page, under the article's own headings.
const EASY = '#5b8def', HARD = '#e2685d', HOUSE = '#9AA8FF'
const gmark = (m: string, color: string) => disc(color, `<svg viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${MARK[m][0]}"/></svg>`)
// What goes in front of a list line, by the first word of the line.
const BULLET: Record<string, string> = {
  'Sun sign': planet('SUN'), 'Moon sign': planet('MOON'), 'Rising sign': planet('RISING'),
  ...Object.fromEntries(['Fire', 'Earth', 'Air', 'Water'].map(e => [`${e} (`, gmark(e, GROUP_COLOR[e])])),
  ...Object.fromEntries(['Cardinal', 'Fixed', 'Mutable'].map(m => [`${m} (`, gmark(m, LILAC)])),
  'Conjunction (': disc(LILAC, icon('conjunction')), 'Sextile (': disc(EASY, icon('sextile')), 'Square (': disc(HARD, icon('square')),
  'Trine (': disc(EASY, icon('trine')), 'Opposition (': disc(HARD, icon('opposition')),
}
const SPEED: Record<string, string[]> = { Personal: ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS'], Social: ['JUPITER', 'SATURN'], Outer: ['URANUS', 'NEPTUNE', 'PLUTO'] }
// Step 9's four patterns: Frida's three in Cancer, the elements, the rising line that halves the chart, and the text's own Capricorn example.
export const houseCoin = (h: number) => disc(HOUSE, `<b>${h}</b>`)
const PATTERNS = [['SUN', 'JUPITER', 'NEPTUNE'].map(planet).join(''), ['Fire', 'Earth', 'Air', 'Water'].map(e => gmark(e, GROUP_COLOR[e])).join(''),
  planet('RISING'), signCoin('Capricorn') + planet('SATURN') + disc(HOUSE, '<b>10</b>')]
const plain = (s: string) => s.replace(/<[^>]+>/g, '').trim()

function readList(ul: string): string {
  const items = [...ul.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1])
  // "1st: self, body" as a small tile: the label up to its colon, then the rest.
  const parts = items.map(i => /^((?:<[^>]*>|[^<:])*):(?:<\/strong>)?\s*([\s\S]*)$/.exec(i)).map(m => m && [m[1].replace(/<\/?strong>/g, ''), m[2]])
  const label = (i: number) => plain(parts[i]?.[0] ?? '')
  const face = label(0) === '1st' ? (i: number) => disc(HOUSE, `<b>${i + 1}</b>`)
    : label(0) === 'Sun' ? (i: number) => planet(label(i).toUpperCase())
    : label(0) === 'Aries' ? (i: number) => signCoin(label(i)) : null
  if (face && parts.every(Boolean)) return `<ul class="rcgrid">${parts.map((p, i) => `<li><strong>${face(i)}${p![0]}<span class="sr-only">:</span></strong> ${p![1]}</li>`).join('')}</ul>`
  const first = items.map(plain)
  if (first[0]?.startsWith('Personal')) return `<ul class="seasons">${items.map((it, i) => `<li><span class="minis">${SPEED[first[i].split(' ')[0]].map(planet).join('')}</span>${it}</li>`).join('')}</ul>`
  // What each kind of birth data gives you: rising sign and houses with a time, planets in their signs without.
  if (first[0]?.startsWith('With a birth time')) return `<ul class="seasons">${items.map((it, i) => `<li><span class="minis">${i ? ['SUN', 'VENUS', 'MARS'].map(planet).join('') : planet('RISING') + houseCoin(1) + houseCoin(10)}</span>${it}</li>`).join('')}</ul>`
  if (first[0]?.startsWith('Stelliums')) return `<ul class="seasons">${items.map((it, i) => `<li><span class="minis">${PATTERNS[i] ?? ''}</span>${it}</li>`).join('')}</ul>`
  const marks = first.map(t => Object.entries(BULLET).find(([k]) => t.startsWith(k))?.[1])
  if (marks.every(Boolean)) return `<ul class="coins">${items.map((it, i) => `<li>${marks[i]}${it}</li>`).join('')}</ul>`
  return first[0]?.startsWith('Note what birth data') ? ul.replace('<ul>', '<ul class="rccheck">') : ul
}
const three = (p: string, s: string, h: string) => row([['Planet', p, DISC[p.toUpperCase()]], ['Sign', s, GROUP_COLOR[ELEMENT_OF[s]]], ['House', h, HOUSE]])

function readYourChart(html: string): string {
  const [intro, ...rest] = html.split(/<h2>/)
  const secs = rest.map(r => r.split('</h2>'))
  // Reworded so the steps no longer line up? Then show the plain article.
  if (secs.length !== 11 || secs.slice(1, 10).some(([h], i) => !plain(h).startsWith(`Step ${i + 1}:`))) return html
  // "Open your chart before you start" goes inside "Before You Start", so the steps begin on a phone's first screen (owner yes 12/30).
  const chart = /<p>Open your chart before you start\.[\s\S]*?<\/p>/.exec(intro)?.[0] ?? ''
  secs[0][1] = chart + secs[0][1]
  const dress = all(h => h.replace(/<ul>[\s\S]*?<\/ul>/g, readList),
    cut('To read an empty house', 'Put together, astrologers would', 'Venus in Scorpio in the 10th keeps', 'A common practice gives', 'Take a Scorpio rising with', 'A chart is read as a description', 'Modern astrology adds', 'Read the ten planets first'),
    h => h.replace(' If the Moon changed sign on your birth day', '<span class="rcbreak"></span>If the Moon changed sign on your birth day'),
    put('Take Venus in Scorpio', three('Venus', 'Scorpio', '7th')),
    put('Now change one part', three('Venus', 'Gemini', '7th')),
    put('Venus in Scorpio in the 10th keeps', three('Venus', 'Scorpio', '10th')),
    put('<strong>A worked example\\.', row([['Sun', '10\u00b0 Aries', GROUP_COLOR.Fire], ['Moon', '14\u00b0 Cancer', GROUP_COLOR.Water], ['Apart', '94\u00b0', HARD]])),
    coinOn('Moon aspects need care', planet('MOON')),
    put('Take a Scorpio rising with', row([['Rising', 'Scorpio', GROUP_COLOR.Water], ['Older ruler', 'Mars', DISC.MARS], ['Mars is in', 'Libra', GROUP_COLOR.Air]])))
  const folds = secs.slice(0, 10).map(([h, body], i) =>
    `<details class="rcstep"${i === 0 ? ' open' : ''}><summary>${wheel(i, true)}<h2>${h}</h2><svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="rcin">${wheel(i)}<div class="rctext">${dress(body)}</div></div></details>`)
  return `${chartBase(FRIDA)}${intro.replace(chart, '')}<p class="rcnote">Open a step to read it. The pictures are Frida Kahlo\u2019s chart, with the part to look at lit up.</p><div class="rcsteps">${folds.join('')}</div><h2>${secs[10][0]}</h2>${dress(secs[10][1])}`
}

// Lesson 38, "Mercury retrograde": the dates get their signs, the shadow periods get a still of the folded path, and the lists get discs.
const pair = (...ids: string[]) => `<div class="signrow">${ids.map(planet).join('')}</div>`
const mercuryRetrograde = all(
  cut('In the weeks around that pass', 'Astrologers who use the shadows', 'Modern astrologers read Mercury retrograde', 'The chart describes; it does not', 'Some astrologers also suggest'),
  h => h.replace(/<ul>[\s\S]*?<\/ul>/g, ul => /<strong>Aries:/.test(ul) ? readList(ul) : ul)
    // A sign's name may be a link by now.
    .replace(/<td>(?:<a [^>]*>)?(\w+)(?:<\/a>)?(?:, back into (?:<a [^>]*>)?(\w+)(?:<\/a>)?)?<\/td>(?=\s*<\/tr>)/g, (cell, a: string, b?: string) => a in ELEMENT_OF ? `<td><span class="minis">${minis(b ? [a, b] : [a])}</span>${cell.slice(4)}` : cell),
  coinOn('Here is why\\.', planet('MERCURY')),
  coinOn('\\(The more familiar image', planet('MARS')),
  put('Mercury turns retrograde about three times', row([['How often', '3 times a year', LILAC], ['Each lasts', 'About 3 weeks', LILAC], ['In all', '19% of the time', LILAC]])),
  put('For comparison, Venus', pair('VENUS', 'MARS')),
  put('<strong>The preshadow', foldedPath()),
  coinOn('Traditionally Mercury signifies', planet('MERCURY')),
  coinOn('The popular link with phones', planet('MERCURY')),
  put('Because Mercury is retrograde roughly', row([['Born with it', '1 in 5', LILAC], ['On your chart', 'Retrograde', LILAC], ['Elsewhere', 'R or Rx', LILAC]])),
  coinOn('Astrologers often read a natal', planet('MERCURY')),
  put('For how retrograde planets work', pair('VENUS', 'MARS', 'SATURN')),
)

// Lesson 24, "Retrograde planets": the still of two years over the list of how often, then a disc on each planet's paragraph.
// Its headings (approved 12/29) are saved in the article when it ships; until then they're added here, never twice.
const T = '(?:<[^>]+>)*'
const RETRO_HEADINGS = [
  heading('Here is roughly how often', 'How common it is'),
  heading('The common modern reading', 'What it means in a birth chart'),
  heading('Not every retrograde counts the same', 'Which ones matter most'),
]
const slow = pair('URANUS', 'NEPTUNE', 'PLUTO')
const retrogradePlanets = all(
  h => /<h2/.test(h) ? h : RETRO_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('For Mercury and Venus, which orbit', 'Saturn retrograde is read', 'A planet that was stationary', "Then read the planet's sign", 'Retrograde in the sky'),
  coinOn('The geometry differs by planet', planet('MARS')),
  coinOn(`For ${T}Mercury${T} and ${T}Venus${T}, which orbit`, planet('MERCURY')),
  coinOn(`The ${T}Sun${T} and ${T}Moon${T} are never`, planet('SUN')),
  put(`${T}Mercury${T}: about`, lanes()),
  ...['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].flatMap(p => [
    coinOn(`${T}${p}${T}: (?:about|once)`, planet(p.toUpperCase())),
    coinOn(`${T}${p}${T} retrograde${T} (?:at birth )?is read`, planet(p.toUpperCase())),
  ]),
  put(`${T}Uranus${T}, ${T}Neptune${T}, and ${T}Pluto${T}: once`, slow),
  put(`For ${T}Uranus${T}, ${T}Neptune`, slow),
  // The last line names two guides; the words are the links (owner 12/30).
  h => h.replace('covered in the Mercury retrograde guide and the transits guide', 'covered in the <a href="/blog/mercury-retrograde-meaning">Mercury retrograde guide</a> and the <a href="/blog/how-to-read-transits">transits guide</a>'),
  put('To check your own chart, find', `<div class="fatwo">${row([['On your chart', 'Retrograde', LILAC], ['Elsewhere', 'R or Rx', LILAC]]).replace(' exrow', '')}</div>`),
)

// Lesson 25, "The outer planets": a disc where each planet is introduced, tiles for the signs they rule, and two people with the
// same Pluto sign. Its headings (approved 12/29) are saved in the article when it ships, as in lesson 24.
const OUTER_HEADINGS = [
  heading(`${T}Uranus${T} takes about`, 'How slowly they move'),
  heading('Modern astrologers gave each', 'The signs they rule'),
  heading(`Astrologers read ${T}Uranus`, 'What each one stands for'),
  heading('The strongest personal signal', 'When one touches your own planets'),
]
const outerPlanets = all(
  h => /<h2/.test(h) ? h : OUTER_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  // A planet's name may be a link by now, so these breaks allow for one.
  h => ['Neptune was found in 1846', 'What makes them personal', 'The traditional rulers are not', 'Uranus in the 4th', 'Neptune in the 7th', 'Pluto in the 1st', 'Because the outer planets', 'As with any aspect', 'If you find none']
    .reduce((x, w) => x.replace(new RegExp(`([.!]) (?=${T}${w.replace(' ', `${T} `)})`), '$1</p><p>'), h),
  ...['Uranus', 'Neptune', 'Pluto'].flatMap(p => [
    coinOn(`${T}${p}${T} takes about`, planet(p.toUpperCase())),
    coinOn(`(?:Astrologers read ${T}${p}${T} as|${T}${p}${T} is read as)`, planet(p.toUpperCase())),
  ]),
  put('Modern astrologers gave each', row([['Uranus', 'Aquarius', DISC.URANUS], ['Neptune', 'Pisces', DISC.NEPTUNE], ['Pluto', 'Scorpio', DISC.PLUTO]])),
  put('Because the outer planets move', plutoPair()),
)

// Lesson 28, "Intercepted signs": the worked example as tiles, one moment at two latitudes, and the three schools side by side.
// Its headings (approved 12/29) are saved in the article when it ships, as in lessons 24 and 25.
const INTERCEPT_HEADINGS = [
  heading('The zodiac is twelve equal signs', 'Why it happens'),
  heading('Here is a worked example', 'How to spot one'),
  heading('How to read an interception', 'Astrologers don\u2019t agree on the meaning'),
  heading('Even without any special interpretation', 'What changes either way'),
]
const intercepted = all(
  h => /<h2/.test(h) ? h : INTERCEPT_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  h => ['Because the zodiac crosses', 'One house might', 'And because two signs', 'Taurus, all 30', 'At a latitude of', 'In that reading, someone', 'The same school reads', 'In the example, no house', 'When you trace']
    .reduce((x, w) => x.replace(new RegExp(`([.!]) (?=${T}${w.replace(/(\w)([ ,])/, `$1${T}$2`)})`), '$1</p><p>'), h),
  put('Placidus, the system', `<div class="fatwo">${row([['Equal and Whole Sign', 'Never skip a sign', LILAC], ['Placidus', 'Can skip a sign', LILAC]]).replace(' exrow', '')}</div>`),
  coinOn('Interceptions always come in', signCoin('Taurus') + signCoin('Scorpio')),
  put('Interceptions are more common', northPair()),
  coinOn('In that reading, someone', planet('VENUS') + signCoin('Scorpio')),
  put('Here is a worked example', row([['1st house starts', '28\u00b0 Aries', GROUP_COLOR.Fire], ['Skipped', 'Taurus', GROUP_COLOR.Earth], ['2nd house starts', '2\u00b0 Gemini', GROUP_COLOR.Air]])),
  put('Traditional astrology doesn', row([['Traditional', 'Not used', LILAC], ['One modern school', 'Muffled', LILAC], ['Others today', 'Little weight', LILAC]])),
  coinOn(`In the example, no house`, planet('VENUS')),
  // The step a reader wants next, right after "in your own chart". The chart page names any intercepted sign in its Houses section.
  h => h.replace(/<p>To find interceptions in your own chart[\s\S]*?<\/p>/, p => `${p}<p class="skmine"><a class="btn" href="/birth-chart?ref=intercepted-lesson">Make my chart</a><span>If you have one, the Houses section will say so.</span></p>`),
  h => h.replace('as in finding your dominant planet', 'as in <a href="/blog/finding-your-dominant-planet">finding your dominant planet</a>'),
)

// Lesson 23, "Rulers and dignity": the seven typed lines become a table, read from the lines themselves, so if they're reworded the
// plain lines come back. Frida Kahlo's three are marked in it. Headings (approved 12/29) are saved in the article when it ships.
const DIGNITY_HEADINGS = [
  heading('Here is the table\\.', 'Where each planet is strong or weak'),
  heading('Where do Uranus, Neptune', 'The three newer planets'),
  heading('A planet in domicile is read', 'What the four conditions mean'),
  heading('To check your own chart', 'Try it on your chart'),
]
const FRIDA_IN: Record<string, string> = { Moon: 'Taurus', Mars: 'Capricorn', Jupiter: 'Cancer' }
const LINE = /^(\w+): domicile (.+?)\. Exalted in (.+?)\. Detriment in (.+?)\. Fall in (.+?)\.$/
function dignityTable(html: string): string {
  const found = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => ({ all: m[0], cells: LINE.exec(plain(m[1])) })).filter(m => m.cells)
  if (found.length !== 7) return html
  const rows = found.map(({ cells }) => {
    const [, p, ...signs] = cells!
    return `<tr style="--k:${DISC[p.toUpperCase()]}"><th scope="row">${planet(p.toUpperCase())}<span class="dgname">${p}</span></th>${signs.map((s, i) =>
      `<td>${s.split(' and ').map(x => (i === 1 && FRIDA_IN[p] === x ? `<mark>${x}</mark>` : `<span>${x}</span>`)).join('')}</td>`).join('')}</tr>`
  }).join('')
  const table = `<figure class="dgtable"><table><thead><tr><th scope="col"><span class="sr-only">Planet</span></th><th scope="col">Domicile</th><th scope="col">Exaltation</th><th scope="col">Detriment</th><th scope="col">Fall</th></tr></thead><tbody>${rows}</tbody></table><figcaption>Marked: Frida Kahlo\u2019s Moon, Mars, and Jupiter, all exalted. Her other four planets aren\u2019t in any of their signs here, which is ordinary.</figcaption></figure>`
  return found.reduce((h, m, i) => h.replace(m.all, i ? '' : table), html)
}
const scored = (cells: [string, string, string][]) => `<ul class="dgex">${cells.map(([p, s, how]) => `<li>${planet(p.toUpperCase())}<b>${p} in ${s}</b><span>${how}</span></li>`).join('')}</ul>`
// The ring's four marks (DignityRing.tsx), so its key sits beside each definition: filled is strong, hollow is weak.
const dgMark = (kind: 'home' | 'honor' | 'far' | 'low') => `<span class="hcoin dgmark ${kind}" style="--k:${DISC.MARS}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#mars"></use></svg></span>`
const dignity = all(
  h => /<h2/.test(h) ? h : DIGNITY_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  dignityTable,
  cut('Domicile, also called', 'Exaltation is a planet', 'Detriment is a planet in the sign', 'Fall is a planet', 'A planet in none of these', 'Mercury is the odd case', 'Modern astrologers name Uranus', 'For dignity, though', 'Modern astrologers tend to read', 'Most charts end up', 'The Sun is in domicile', 'That person has three'),
  coinOn('Domicile, also called', dgMark('home')), coinOn('Exaltation is a planet', dgMark('honor')),
  coinOn('Detriment is a planet in the sign', dgMark('far')), coinOn('Fall is a planet', dgMark('low')),
  coinOn('Mercury is the odd case', planet('MERCURY')),
  put('Modern astrologers name', row([['Uranus', 'Aquarius', DISC.URANUS], ['Neptune', 'Pisces', DISC.NEPTUNE], ['Pluto', 'Scorpio', DISC.PLUTO]])),
  coinOn('A planet in domicile is read', planet('MARS') + signCoin('Aries')),
  coinOn('An exalted planet is read', planet('MOON') + signCoin('Taurus')),
  coinOn('A planet in detriment is read', planet('MARS') + signCoin('Libra')),
  coinOn('A planet in fall is read', planet('SUN') + signCoin('Libra')),
  h => h.replace(/(<p>Most charts end up with a mix[\s\S]*?<\/p>)/, '$1<p class="skmine"><a class="btn" href="/birth-chart?ref=dignity-lesson">Make my chart</a><span>Your birth date is enough for this.</span></p>'),
  put('The Sun is in domicile', scored([['Sun', 'Leo', 'Domicile'], ['Moon', 'Scorpio', 'Fall'], ['Mercury', 'Virgo', 'Domicile and exaltation'], ['Venus', 'Virgo', 'Fall'], ['Mars', 'Taurus', 'Detriment'], ['Jupiter', 'Pisces', 'Domicile'], ['Saturn', 'Aries', 'Fall']])),
  h => h.replace('used in finding your dominant planet, and the planets pages', 'used in <a href="/blog/finding-your-dominant-planet">finding your dominant planet</a>, and the <a href="/astrology-planets">planets pages</a>'),
)

// Lesson 30, "Tropical vs sidereal": the four seasonal signs, the gap then and now, and each worked example as a small sum.
// Headings (approved 12/29) are saved in the article when it ships.
const ZODIAC_HEADINGS = [
  heading('The tropical zodiac starts from', 'Seasons or stars'),
  heading('Why the two starting lines drift', 'A gap that keeps growing'),
  heading('Here is the practical part', 'What happens to your sign'),
  heading('Which zodiac to use', 'Choosing between them'),
]
const sum = (from: string, a: string, to: string, b: string) => row([['Tropical', `${from} ${a}`, GROUP_COLOR[ELEMENT_OF[a]]], ['Take away', '24\u00b0', LILAC], ['Sidereal', `${to} ${b}`, GROUP_COLOR[ELEMENT_OF[b]]]])
const twoZodiacs = all(
  h => /<h2/.test(h) ? h : ZODIAC_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('Both divide the ecliptic', 'The solstices and the September', 'The signs are still twelve', 'The stars are not what moves', 'Other ayanamsas exist', 'Someone else born with', 'So a Sun in roughly'),
  put('The solstices and the September', row([['March equinox', 'Aries', GROUP_COLOR.Fire], ['June solstice', 'Cancer', GROUP_COLOR.Water], ['September equinox', 'Libra', GROUP_COLOR.Air], ['December solstice', 'Capricorn', GROUP_COLOR.Earth]]).replace(' exrow', ' exrow mmfour')),
  put('The stars are not what moves', gapPair()),
  put('Worked example', sum('10\u00b0', 'Taurus', '16\u00b0', 'Aries')),
  put('Someone else born with', sum('27\u00b0', 'Taurus', '3\u00b0', 'Taurus')),
  put('The same subtraction applies', fridaBoth()),
)

// Lesson 35, "Moon phases": its three headings and the list of eight (typed as plain lines until 12/30), and each phase gets the Moon you'd see.
// If a line is reworded, it stays plain text.
const PHASE_LINE = /^(\d+ to \d+ degrees): (.+)$/
const less = (moon: string, sun: string, ahead: string) => row([[moon, String(Number(ahead) + Number(sun)), DISC.MOON], ['Minus Sun', sun, DISC.SUN], ['Ahead by', `${ahead}\u00b0`, LILAC]])
const moonPhases = all(
  h => h.replace(/<p>(How to find your birth phase|What astrologers read in each phase|Following the monthly cycle)<\/p>/g, '<h2>$1</h2>'),
  h => h.replace(/<(p|ul)>\s*((?:<li>)?0 to 45 degrees: [\s\S]*?)<\/\1>/, (p, _tag: string, lines: string) => {
    const found = lines.replace(/<\/?li>/g, '\n').trim().split(/\s*\n\s*/).map(l => PHASE_LINE.exec(l))
    return found.length === 8 && found.every((m, i) => m?.[2] === EIGHT[i].name) ? `<ul class="coins phlist">${found.map((m, i) => `<li>${moonCoin(i)}${m![1]}: <strong>${m![2]}</strong></li>`).join('')}</ul>` : p
  }),
  cut('Then the angle keeps growing', 'It is also why each New Moon', 'In the 20th century', "Subtract the Sun's number", 'In the monthly sky, modern', 'Many people who follow'),
  h => EIGHT.reduce((x, p, i) => x.replace(new RegExp(`<p>(${p.name} \\(\\d+ to \\d+\\)\\.)`), (_m, lead: string) => `<p class="layer">${moonCoin(i)}<strong>${lead}</strong>`), h),
  put('It is also why each New Moon', `<div class="fatwo">${row([['New Moon', 'In the Sun\u2019s sign', LILAC], ['Full Moon', 'In the opposite sign', LILAC]]).replace(' exrow', '')}</div>`),
  put("Subtract the Sun's number", signStarts()),
  put('Worked example', less('Moon', '70', '115')),
  put('A second example', less('Moon + 360', '290', '85')),
  put('The Moon gains on the Sun', fridaGap()),
  put('The phases in the sky are easy', fourWeeks()),
)

// Lesson 36, "Eclipses": its five headings (typed as plain lines until 12/30), a still beside each idea, and the degrees to look up at the end.
const eclipses = all(
  h => h.replace(/<p>(The two kinds|Why eclipses move through the signs|Finding where an eclipse falls in your chart|Contacts to natal planets|Timing)<\/p>/g, '<h2>$1</h2>'),
  cut('Most months the New and Full Moons', 'These are interpretive traditions', 'Because they track the nodes', 'Suppose your 6th house cusp', 'Reading "whatever house', 'Contacts to the Sun, Moon'),
  put('A solar eclipse happens at', `<div class="fatwo orpair ecpair"><div class="dstiles"><div class="dstile">${lineUp(false)}<b>Solar eclipse</b><small>The Moon blocks the Sun</small></div><div class="dstile">${lineUp(true)}<b>Lunar eclipse</b><small>Earth\u2019s shadow falls on the Moon</small></div></div></div>`),
  coinOn('A solar eclipse happens at', planet('SUN')), coinOn('A lunar eclipse happens at', planet('MOON')),
  put('Because they track the nodes', `<figure class="fathree"><figcaption>Where the two nodes are. Around a change, an eclipse can fall one sign over.</figcaption>${row([['Until mid 2026', 'Pisces and Virgo', LILAC], ['Until early 2028', 'Aquarius and Leo', LILAC], ['Until late 2029', 'Capricorn and Cancer', LILAC]])}</figure>`),
  put('Reading "whatever house', ariesStrip()),
  h => h.replace('<h2>Timing</h2>', () => `${fridaEclipse()}<h2>Timing</h2>`),
  h => h.replace(/(<p>A practical way to start: [\s\S]*?<\/p>)/, (_m, p: string) => `${p}${fiveOf2027(signCoin)}<p class="skmine"><a class="btn" href="/birth-chart?ref=eclipse-lesson">Make my chart</a><span>Add your birth time to see the houses.</span></p>`),
)

// Lesson 26, "The North Node": the crossing paths, the two readings, both ways to calculate it, a disc on each sign and house example, the ages, and Frida's.
const nodeTiles = (south: [string, string], north: [string, string]) => `<div class="fatwo">${row([[...south, SOUTH], [...north, NORTH]]).replace(' exrow', '')}</div>`
const northNode = all(
  cut('The North Node is where the Moon', 'Neither is a body', 'The <strong>mean node</strong> averages', 'The two are never far apart', 'In the evolutionary school', 'A North Node in the 10th house', 'A North Node in the 7th', 'A North Node in the 2nd', 'Halfway between, at about 9', 'Astrologers who use the developmental', 'Then check for planets near'),
  put('The North Node is where the Moon', crossings()),
  cut('One full circuit takes'), put('One full circuit takes', `<ul class="nnback" aria-label="The order the nodes go in">${['Aries', 'Pisces', 'Aquarius'].map(s => `<li>${signCoin(s)}${s}</li>`).join('')}</ul>`),
  put('The <strong>mean node</strong> averages', twoPaces()),
  put('The modern reading treats', nodeTiles(['South Node', 'What comes easily'], ['North Node', 'Room to develop'])),
  h => h.replace(/<li>(?=<strong>North Node in (?:<a [^>]*>)?(\w+))/g, (all, s: string) => (ELEMENT_OF[s] ? `<li>${signCoin(s)}` : all)).replace(/<ul>(?=\s*<li><span class="hcoin")/, '<ul class="coins nnlist">'),
  coinOn('A North Node in the 10th house', houseCoin(10)), coinOn('A North Node in the 7th', houseCoin(7)), coinOn('A North Node in the 2nd', houseCoin(2)),
  put('Because the nodes take about 18.6', nodeAges()),
  coinOn('Halfway between, at about 9', disc(SOUTH, icon('north-node').replace('<svg ', '<svg style="transform:rotate(180deg)" '))),
  coinOn('Find your North Node in your', disc(NORTH, icon('north-node'))),
  put('Then check for planets near', '<p class="skmine"><a class="btn" href="/birth-chart?ref=node-lesson">Make my chart</a><span>Add your birth time to see the houses.</span></p>'),
  h => h.replace(/(<p[^>]*>Then check for planets near[\s\S]*?<\/p>)/, (_m, p: string) => `${p}${fridaNodes()}`),
)

// Lesson 39, "The Saturn return": the 18 Libra example as two real returns, a dial on each checkpoint, and a disc on each house.
const saturnReturn = all(
  cut('The first one arrives around', 'Saturn is also retrograde for about', 'That is why people describe', 'If its retrograde loop happens', 'Its symbolism is slow', 'The common interpretation is', 'The chart describes the timing', 'These are also ordinary events'),
  put('The exact hit is a single degree', `<div class="fatwo">${row([['The exact spot', 'One degree', DISC.SATURN], ['The time around it', '2 or 3 years', LILAC]]).replace(' exrow', '')}</div>`),
  put('Someone is born with Saturn at 18', onceOrThree()),
  coinOn('Modern astrologers read the first', planet('SATURN')),
  h => h.replace(/<ul>(?=\s*<li><strong>About 7:)([\s\S]*?)<\/ul>/, (_m, li: string) => { let n = 0; return `<ul class="coins lfdials">${li.replace(/<li>/g, () => `<li>${disc('#252C58', dial(++n))}`)}</ul>` }),
  put('In traditional astrology Saturn', row([['Rules', 'Capricorn and Aquarius', LILAC], ['Exalted in', 'Libra', GROUP_COLOR.Air], ['In fall in', 'Aries', GROUP_COLOR.Fire]])),
  h => h.replace(/<ul>(?=\s*<li><strong>(?:<a [^>]*>)?1st house)([\s\S]*?)<\/ul>/, (_m, li: string) => { let n = 0; return `<ul class="coins lfhouses">${li.replace(/<li>/g, () => `<li>${houseCoin(++n)}`)}</ul>` }),
  coinOn('Around 59, Saturn comes home', planet('SATURN')),
)

// Lesson 40, "The Jupiter return": its three approved headings (until they are saved in the database), the 9 Virgo example as six real dates, and an age on each return.
const JUPITER_HEADINGS = [heading('What astrologers read into it', 'What astrologers expect from it'), heading('Each return lands at a different point', 'The same return at different ages'), heading(`(?:<a [^>]*>)?Jupiter(?:</a>)? is retrograde for about four months`, 'When it happens')]
const ageCoin = (n: number) => disc(DISC.JUPITER, `<b>${n}</b>`)
const jupiterReturn = all(
  h => /<h2/.test(h) ? h : JUPITER_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('Because the cycle is a little shorter', 'An ephemeris, a table of', 'So the Jupiter return is commonly', 'Without a birth time, you still', 'At 12, the return sits', 'At 24, it falls in', 'At 36, it arrives a few', 'At 48, 59, and 71', 'The planet makes the same trip'),
  put('A worked example', sixReturns()),
  put('What astrologers read into it', row([['Rules', 'Sagittarius and Pisces', LILAC], ['Exalted in', 'Cancer', GROUP_COLOR.Water], ['In fall in', 'Capricorn', GROUP_COLOR.Earth]])),
  put('Houses need a birth time', `<div class="fatwo">${row([['1st house', 'Yourself', LILAC], ['4th house', 'Home and family', LILAC], ['7th house', 'Partners', LILAC], ['10th house', 'Work', LILAC]]).replace(' exrow', '')}</div>`),
  coinOn('The traditional caution is excess', planet('JUPITER')),
  coinOn('At 12, the return sits', ageCoin(12)), coinOn('At 24, it falls in', ageCoin(24)), coinOn('At 36, it arrives a few', ageCoin(36)), coinOn('At 48, 59, and 71', ageCoin(48)),
)

// Lesson 41, "The Saturn opposition": its three approved headings (until they are saved), the 10 Taurus example as three real days, and the house pairs.
const OPPOSITION_HEADINGS = [heading('As with the return, the exact hit', 'How long it lasts'), heading('Astrologers read the opposition as', 'A look back at what you built'), heading('Houses need a birth time', 'The two houses involved')]
const saturnOpposition = all(
  h => /<h2/.test(h) ? h : OPPOSITION_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('The second, the one most people', 'Someone with natal Saturn at 10', 'The Saturn return calculator', 'Common questions in astrological', 'In Placidus houses, which', 'Natal Saturn in the 10th', 'Natal Saturn in the 2nd', 'Natal Saturn in the 7th', 'It is not a minor transit'),
  put('Someone with natal Saturn at 10', threeCrossings()),
  put('Common questions in astrological', `<div class="fatwo">${row([['Return, 29.5', 'You build', DISC.SATURN], ['Opposition, 44', 'You look it over', HARD]]).replace(' exrow', '')}</div>`),
  put('Natal Saturn in the 10th', facing([[10, 'Career', 4, 'Private life'], [2, 'Your money', 8, 'Shared money'], [7, 'Partners', 1, 'Yourself']], houseCoin)),
  coinOn('The opposition is generally', disc('#252C58', dial(2))),
)

// Lesson 43, "Your progressed Moon": its four approved headings (until they are saved), the count as a calendar, and the example's next three sign changes.
const PROGRESSED_HEADINGS = [heading('That pace is why astrologers', 'A new chapter every two and a half years'), heading('How to find yours', 'Working out your own'), heading('The sign changes are the moments', 'When it changes sign'), heading('The progressed lunar return comes', 'When it comes back around')]
const IN_SCORPIO = '(?:In <a [^>]*>Scorpio</a>|In Scorpio), astrologers'
const duo = (cells: [string, string, string][]) => `<div class="fatwo">${row(cells).replace(' exrow', '')}</div>`
const progressedMoon = all(
  h => /<h2/.test(h) ? h : PROGRESSED_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('It spends roughly two and', 'A progressed Moon in', 'When it moves into', 'Someone born at 8:00', 'From there, it moves', 'Birth Chart Library does not', 'Astrologers often describe the change', 'The first one falls a year'),
  put('It spends roughly two and', duo([['Sun', 'A degree a year', DISC.SUN], ['Moon', 'A degree a month', DISC.MOON]])),
  h => h.replace(new RegExp(` (?=${IN_SCORPIO})`), '</p><p>'),
  coinOn('A progressed Moon in', signCoin('Aries')), coinOn('When it moves into', signCoin('Taurus')), coinOn(IN_SCORPIO, signCoin('Scorpio')),
  put('Someone born at 8:00', thirtyDays()),
  put('A birth time matters more', duo([['The Moon in an hour', 'Half a degree', DISC.MOON], ['Which stands for', 'Two weeks', LILAC]])),
  put('Astrologers often describe the change', `<figure class="fathree"><figcaption>Born June 5, 1995: the age when each new chapter starts</figcaption>${row([['Libra', 'Age 29', GROUP_COLOR.Air], ['Scorpio', 'Age 31', GROUP_COLOR.Water], ['Sagittarius', 'Age 33', GROUP_COLOR.Fire]])}</figure>`),
  put('The first one falls a year', duo([['Progressed Moon', '27 to 28', DISC.MOON], ['Saturn return', 'Around 29.5', DISC.SATURN]])),
)

// Lessons 37, 42, and 44: the sky now, the sky by days, and the sky each birthday, set against a birth chart.
const PLANET_LINE = (name: string) => `<strong>${name}</strong> (?:usually |typically )?(?:spends|takes)`
const transits = all(
  cut('The second is a moving planet', 'The transit describes a theme', 'Its return to the exact natal', 'Saturn\'s hard aspects', 'A Saturn square to the natal', 'A single Saturn or Pluto'),
  put('Two different things are both', duo([['Through a house', 'Needs a birth time', LILAC], ['To a planet', 'The date is enough', LILAC]])),
  put('Example: transiting Mars', duo([['In the sky now', 'Mars', DISC.MARS], ['In the birth chart', 'Venus', DISC.VENUS]])),
  put('Astrologers usually weigh a transit', stays()),
  ...['Sun', 'Moon'].map(n => coinOn(PLANET_LINE(`The ${n}`), planet(n.toUpperCase()))),
  ...['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].map(n => coinOn(PLANET_LINE(n), planet(n.toUpperCase()))),
  put('Saturn\'s hard aspects', duo([['Square', 'About 7', HARD], ['Opposition', '14 to 15', HARD], ['Square', 'About 22', HARD], ['Return', '29.5', DISC.SATURN]])),
  put('Every planet except the Sun and Moon', threePasses()),
  put('You need two things', duo([['Never changes', 'Your birth chart', LILAC], ['Changes every day', 'The sky now', LILAC]])),
)

const PROGRESSIONS_HEADINGS = [heading('The count is simple to do by hand', 'Counting the days'), heading('Because the rule turns one day', 'How fast each point moves'), heading('What astrologers read into it', 'A layer on top of your chart'), heading('Progressions and transits are', 'How it fits with transits')]
const progressions = all(
  h => /<h2/.test(h) ? h : PROGRESSIONS_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('Someone born on March 10', 'The time of day stays the same', 'When it changes sign depends', 'Progressed Mars usually', 'Jupiter and Saturn move slowly', 'When the progressed Sun changes', 'The Aries native whose', 'Progressed Venus conjunct', 'Because progressed Venus', 'When it moves through the 12th'),
  put('Someone born on March 10', duo([['30 days after birth', 'April 9, 1990', LILAC], ['Stands for', 'Age 30', LILAC]])),
  put('The progressed Sun moves about', howFar()),
  coinOn('The progressed Sun moves about', planet('SUN')), coinOn('The progressed Moon moves about', planet('MOON')), coinOn('Progressed Mercury moves', planet('MERCURY')), coinOn('Progressed Mars usually', planet('MARS')), coinOn('Jupiter and Saturn move slowly', planet('JUPITER')),
  put('When it changes sign depends', sunSigns()),
  coinOn('Progressed Venus conjunct', planet('VENUS')),
  put('When it moves through the 12th', duo([['12th house', 'Quieter, inward', LILAC], ['10th house', 'Work, public life', LILAC]])),
)

const SOLAR_HEADINGS = [heading('The moment falls within about a day', 'Not always on your birthday'), heading('Two details have to be right', 'The time and the place'), heading('How astrologers read it', 'Reading the year'), heading('The solar return does not replace', 'Keep your birth chart beside it')]
const solarReturn = all(
  h => /<h2/.test(h) ? h : SOLAR_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('Someone born late in the evening', 'If the birth time is off', 'With an uncertain birth time', 'Some use the birthplace', 'The planets\' signs and degrees', 'The practice some people', 'Sun in the 7th house', 'Saturn on the return', 'Venus on the return', 'Mars near the IC', 'And because a solar return'),
  put('Someone born late in the evening', returnTimes()),
  put('If the birth time is off', duo([['Birth time off by', 'Two hours', LILAC], ['Rising sign moves', 'A sign or more', LILAC]])),
  put('Some use the birthplace', twoPlaces()),
  put('Sun in the 7th house', row([['7th', 'Partners', LILAC], ['10th', 'Work', LILAC], ['4th', 'Home', LILAC]])),
  put('The return Ascendant is read', duo([['Aries rising', 'Brisk, active', GROUP_COLOR.Fire], ['Pisces rising', 'Quiet, inward', GROUP_COLOR.Water]])),
  coinOn('Saturn on the return', planet('SATURN')), coinOn('Venus on the return', planet('VENUS')), coinOn('Mars near the IC', planet('MARS')),
)

// Lesson 45 (rewritten 12/30): a shape on each of the five distances, the worked example as tiles, discs on the connections that
// matter, and Frida and Diego's three dates. Matches the new text only, so the old one passes through untouched.
const ASPECT_LINE: Record<string, string> = { Conjunction: LILAC, Sextile: EASY, Square: HARD, Trine: EASY, Opposition: HARD }
const pairCoins = (...ids: string[]) => ids.map(planet).join('')
const synastry = all(
  h => h.replace(/<ul>\s*(<li><strong>Conjunction,[\s\S]*?)<\/ul>/, (_m, items: string) =>
    `<ul class="coins">${items.replace(/<li>(?=<strong>(\w+),)/g, (_l, n: string) => `<li>${disc(ASPECT_LINE[n], icon(n.toLowerCase()))}`)}</ul>`),
  put('Say your Venus is at 14', row([['Your Venus', '14\u00b0 Leo', LILAC], ['Their Mars', '17\u00b0 Aries', DISC.SUN], ['Apart', '117\u00b0', EASY]])),
  coinOn('<strong>Your Sun and their Moon', pairCoins('SUN', 'MOON')), coinOn('<strong>Venus and Mars', pairCoins('VENUS', 'MARS')),
  coinOn('<strong>Your Moon and their Moon', pairCoins('MOON', 'MOON')), coinOn('<strong>Saturn', planet('SATURN')),
  coinOn('<strong>The North and South Nodes', planet('NORTH_NODE').replace('#north_node', '#north-node')),
  put('So (?:<a [^>]*>)?synastry', row([['1929', 'Married', LILAC], ['1939', 'Divorced', LILAC], ['1940', 'Married again', LILAC]])),
  h => h.replace(/(<li><strong>Read the closest lines first[\s\S]*?<\/ol>)/, '$1<p class="skmine"><a class="btn" href="/calculators/synastry">Compare two charts</a><span>You only need two birthdays to start.</span></p>'),
  put('The Moon is the one to be careful', duo([['No time needed', 'Planet to planet', LILAC], ['Birth time needed', 'Rising sign, houses', LILAC]])),
  coinOn('With a friend or a sister', pairCoins('MERCURY', 'MOON')), coinOn('At work, look at', pairCoins('MERCURY', 'SATURN')),
)

// Lesson 46 (rewritten 12/30): the near and far halfway points, a disc on each planet, and what needs a birth time.
const composite = all(
  put('(?:<a [^>]*>)?Synastry(?:</a>)? keeps', duo([['Synastry', 'Stays two charts', LILAC], ['Composite', 'Becomes one chart', LILAC]])),
  put('A circle always has two halfway points', twoHalfways()),
  ...['Sun', 'Moon'].map(n => coinOn(`<strong>The ${n}</strong>`, planet(n.toUpperCase()))), ...['Venus', 'Mars', 'Saturn'].map(n => coinOn(`<strong>${n}</strong>`, planet(n.toUpperCase()))),
  coinOn('Take Saturn', pairCoins('SATURN', 'SUN')), coinOn('In the real sky', pairCoins('MERCURY', 'SUN')),
  put('For most of the planets', duo([['No time needed', 'Most planets', LILAC], ['Both times needed', 'Rising sign, houses', LILAC]])),
)

// Lesson 27: a disc on each sign of the list, close and spread-out stelliums, and three women born in 1981 beside the 1989 example.
const signList = (html: string) => html.replace(/<ul>\s*(<li>(?:<[^>]+>)*Aries(?:<[^>]+>)*:[\s\S]*?)<\/ul>/, (_m, items: string) =>
  `<ul class="coins">${items.replace(new RegExp(`<li>(?=(?:<[^>]+>)*(${NAMES})\\b)`, 'g'), (_l, s: string) => `<li>${signCoin(s)}`)}</ul>`)
const stellium = all(
  cut('It is worth noting which kind', 'That kind of stellium is real', 'Astrologers give it personal weight', 'Jupiter and Saturn are the social', 'Three planets in Virgo means', 'If those planets also aspect', 'Then read each planet in it'),
  put('There is no single rule', duo([['Most common rule', 'Three or more', LILAC], ['Some want', 'Four', LILAC]])),
  put('It is worth noting which kind', closeOrWide()),
  h => h.replace(/<ul>\s*(<li><strong>Sign stellium[\s\S]*?)<\/ul>/, (_m, items: string) =>
    `<ul class="coins">${items.replace('<li><strong>Sign', `<li>${signCoin('Scorpio')}<strong>Sign`).replace('<li><strong>House', `<li>${houseCoin(7)}<strong>House`)}</ul>`),
  coinOn('Mercury is never more than', planet('MERCURY') + planet('VENUS')),
  put('Astrologers give it personal weight', sharedAndOwn()),
  put('Astrologers usually read a stellium sign', duo([['Sun', 'Aries', GROUP_COLOR.Fire], ['Four planets', 'Pisces', GROUP_COLOR.Water]])),
  signList,
  coinOn('Also check the ruler', planet('VENUS')),
  put('A house stellium shifts', row([['7th', 'Partners', LILAC], ['10th', 'Work', LILAC], ['4th', 'Home', LILAC]])),
  coinOn('If those planets also aspect', disc(HARD, icon('square'))),
  put('To find yours', duo([['Birth date only', 'Count by sign', LILAC], ['With a birth time', 'Count by house too', LILAC]])),
)

// Lesson 22 (owner 12/31). Headings approved 12/29; skipped once the database has them.
const DOMINANT_HEADINGS = [
  heading('Start with the chart ruler\\.', 'Four things that give a planet weight'),
  heading('Here is one way to organize all of this\\.', 'Add up the points'),
  heading('For a worked example', 'One chart, scored'),
  heading('Once you have a likely dominant planet', 'What to do with your answer'),
]
const points = (n: number) => disc('#9AA8FF', `<b>${n}</b>`)
const dominant = all(
  h => /<h2/.test(h) ? h : DOMINANT_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('What they agree on is', 'The planet that collects the most', 'Astrologers give it extra weight', 'For Scorpio, Aquarius, and Pisces rising', 'A planet within a few degrees', 'Someone with Saturn a couple', 'Mars in Aries or Capricorn', 'The full table is in', 'A Mercury making four', 'This also works from the date', 'Mercury also makes three', 'An astrologer would read this chart', 'In this example Mercury would', 'Astrologers read a dominant Saturn', 'Those are tendencies'),
  coinOn('The dominant planet is not automatically', planet('SUN')),
  put('Start with the chart ruler', duo([['Sagittarius rising', 'Jupiter', DISC.JUPITER], ['Virgo rising', 'Mercury', DISC.MERCURY]])),
  put('For Scorpio, Aquarius', row([['Scorpio', 'Mars or Pluto', DISC.MARS], ['Aquarius', 'Saturn or Uranus', DISC.SATURN], ['Pisces', 'Jupiter or Neptune', DISC.JUPITER]])),
  coinOn('This factor needs a birth time', planet('RISING')),
  put('A planet within a few degrees', fourAngles()),
  coinOn('Someone with Saturn', planet('SATURN')),
  put('Mars in Aries or Capricorn', duo([['Mars', 'Aries, Capricorn', DISC.MARS], ['Venus', 'Taurus, Libra, Pisces', DISC.VENUS]])),
  put('A Mercury making four', manyOrNone()),
  coinOn('This also works from the date', planet('MOON')),
  coinOn('Chart ruler: 3', points(3)), coinOn('Within about 5 degrees of', points(3)), coinOn('In its own sign or its', points(2)),
  coinOn('Rules the sign your Sun', points(1)), coinOn('Each major aspect', points(1)),
  put('For a worked example', row([['Rising', 'Virgo', GROUP_COLOR.Earth], ['Sun', 'Libra', GROUP_COLOR.Air], ['Moon', 'Gemini', GROUP_COLOR.Air]])),
  coinOn('Mercury: chart ruler', planet('MERCURY')), coinOn('Saturn: on the Midheaven', planet('SATURN')), coinOn('Venus: rules the', planet('VENUS')),
  put('Mercury leads by a wide', exampleTally()),
  put('Without a birth time, the first two', withAndWithout()),
  put('Astrologers read a dominant Saturn', row([['Saturn', 'Structure', DISC.SATURN], ['Venus', 'Taste', DISC.VENUS], ['Mars', 'Drive', DISC.MARS]])),
)

// Lesson 31, Lilith (owner 1/1). Headings approved 12/29; skipped once the database has them. The site may have linked a sign's name.
const LILITH_HEADINGS = [
  heading('There are two ways to calculate it', 'Why sites disagree about your Lilith'),
  heading('The name comes from Jewish folklore', 'The story behind the name'),
  heading('The sign describes the style', 'Lilith by sign and house'),
]
const lilith = all(
  h => /<h2/.test(h) ? h : LILITH_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('The true (or osculating', 'Birth Chart Library uses mean', 'The story most astrologers', 'Angels are sent', 'It is a point of friction', 'Lilith in the 7th house', 'In the 10th it', 'In the 2nd it'),
  put('The true \\(or osculating', twoLiliths()),
  put('Because mean Lilith moves', duo([['Its sign', 'Birth date', LILITH_LILAC], ['Its house', 'Birth time', LILITH_LILAC]])),
  coinOn('Modern astrologers built', disc(LILITH_LILAC, lilithSymbol)),
  ...['Aries', 'Cancer', 'Virgo', 'Scorpio', 'Aquarius'].map(s => coinOn(`Lilith in (?:<a [^>]*>)?${s}`, signCoin(s))),
  coinOn('Lilith in the 7th house', houseCoin(7)), coinOn('In the 10th it', houseCoin(10)), coinOn('In the 2nd it', houseCoin(2)),
  coinOn('Astrologers also look at', planet('VENUS')),
  put('Lilith works best as', `${hawnLilith()}<p class="skmine"><a class="btn" href="/birth-chart?ref=lilith-lesson">Make my chart</a><span>Add your birth time to see its house.</span></p>`),
)

// Lesson 32, the Part of Fortune. Headings approved 12/29; skipped once the database has them.
const FORTUNE_HEADINGS = [
  heading('The formula is', 'Working it out'),
  heading('There is one historical wrinkle', 'Day births and night births'),
  heading('How astrologers read it\\.', 'What it describes'),
]
const fortuneCoin = disc(CREAM, fortuneSymbol)
const fortune = all(
  h => /<h2/.test(h) ? h : FORTUNE_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('Convert each to degrees', 'Then 130 + 335', 'Ptolemy used the day formula', 'If another source shows', 'Modern astrologers often'),
  h => h.replace(/ (?=(?:Part of Fortune in|In) (?:<a [^>]*>)?(?:Taurus|Sagittarius|Virgo)\b)/g, '</p><p>').replace(/ (?=In the (?:2nd|9th|1st|10th) (?:house )?it )/g, '</p><p>'),
  coinOn('The formula is', planet('RISING') + planet('MOON') + planet('SUN')),
  put('Worked example\\.', row([['Rising', '10 Leo', GROUP_COLOR.Fire], ['Moon', '5 Pisces', GROUP_COLOR.Water], ['Sun', '20 Gemini', GROUP_COLOR.Air]])),
  coinOn('Then 130', fortuneCoin),
  put('There is one historical wrinkle', dayAndNight()),
  coinOn('Because the Ascendant moves', planet('RISING')),
  ...['Taurus', 'Sagittarius', 'Virgo'].map(s => coinOn(`(?:Part of Fortune in|In) (?:<a [^>]*>)?${s}`, signCoin(s))),
  ...([['2nd', 2], ['9th', 9], ['1st', 1], ['10th', 10]] as [string, number][]).map(([n, h]) => coinOn(`In the ${n} `, houseCoin(h))),
  coinOn('Traditional astrologers also', planet('MARS')),
  put('Treat the Part of Fortune', `<p class="skmine"><a class="btn" href="/birth-chart?ref=fortune-lesson">Make my chart</a><span>Add your birth time to see your Part of Fortune.</span></p>`),
)

// Lesson 33, the Vertex. Headings approved 12/29; skipped once the database has them. The site may have linked a sign's name.
const VERTEX_HEADINGS = [
  heading('That also means the Vertex depends', 'Finding it in a chart'),
  heading('How astrologers read it\\.', 'What it\u2019s said to mean'),
  heading('The sign is read as the tone', 'Its sign, its house, and planets nearby'),
]
const vertex = all(
  h => /<h2/.test(h) ? h : VERTEX_HEADINGS.reduce((x, [at, node]) => x.replace(at, node), h),
  cut('The prime vertical is a great', 'Where the ecliptic cuts', 'Where the Ascendant is read', 'A 7th house Vertex', 'A 5th house Vertex', 'A 6th house Vertex', 'An 8th house Vertex', 'That planet is read as'),
  h => h.replace(/ (?=(?:A Vertex in|In) (?:<a [^>]*>)?(?:Scorpio|Gemini|Capricorn)\b)/g, '</p><p>'),
  put('Where the ecliptic cuts', archStill()),
  coinOn('That also means the Vertex', planet('RISING')),
  put('Where it falls\\.', duo([['Most often', '5th to 8th house', LILAC], ['Never', '10th house', LILAC]])),
  put('Where the Ascendant is read', twoWays()),
  ...['Scorpio', 'Gemini', 'Capricorn'].map(s => coinOn(`(?:A Vertex in|In) (?:<a [^>]*>)?${s}`, signCoin(s))),
  ...([['A 7th', 7], ['A 5th', 5], ['A 6th', 6], ['An 8th', 8]] as [string, number][]).map(([n, h]) => coinOn(`${n} house Vertex`, houseCoin(h))),
  coinOn('That planet is read as', planet('VENUS') + planet('SATURN') + planet('URANUS')),
  put('The Vertex is a refinement', `<figure class="fathree"><figcaption>All three together, in Chris Pratt\u2019s chart</figcaption>${row([['Tone', 'Gemini', GROUP_COLOR.Air], ['Setting', '8th house', LILAC], ['Close by', 'Venus', DISC.VENUS]])}</figure>`),
)

// Lesson 2, birth chart vs horoscope. The article has its own headings.
const chartOrHoroscope = all(
  cut('"Horoscope" comes from', 'From there it came to mean', 'A useful way to hold', 'They also know one fact', 'Say the column announces', 'Same paragraph, same week', 'And a reader born', 'On Birth Chart Library you can'),
  coinOn('"Horoscope" comes from', disc(DISC.SUN, SUNRISE)),
  put('A useful way to hold', landAndWeather()),
  coinOn('A column writer knows', planet('MOON') + planet('MERCURY')),
  coinOn('They also know one fact', planet('SUN')),
  put('Say the column announces', twoLeos()),
  coinOn('It also can\'t see the rest', planet('MOON') + planet('VENUS')),
  put('The order matters', `<p class="skmine"><a class="btn" href="/birth-chart?ref=horoscope-lesson">Make my chart</a><span>It\u2019s free, and you don\u2019t need an account.</span></p>`),
)

const DECOR: Record<string, (html: string) => string> = {
  'birth-chart-vs-horoscope': chartOrHoroscope,
  'the-vertex-fated-encounters': vertex,
  'part-of-fortune-where-you-thrive': fortune,
  'lilith-in-your-birth-chart': lilith,
  'finding-your-dominant-planet': dominant,
  'stellium-meaning-astrology': stellium,
  'synastry-relationship-astrology': synastry,
  'composite-chart-explained': composite,
  'saturn-return-explained': saturnReturn,
  'the-jupiter-return': jupiterReturn,
  'the-saturn-opposition': saturnOpposition,
  'your-progressed-moon': progressedMoon,
  'how-to-read-transits': transits,
  'progressed-chart-explained': progressions,
  'what-is-a-solar-return': solarReturn,
  'north-node-astrology-meaning': northNode,
  'moon-phases-meaning': moonPhases,
  'eclipse-season-what-eclipses-mean': eclipses,
  'tropical-vs-sidereal-astrology': twoZodiacs,
  'planetary-dignity-rulership-exaltation': dignity,
  'outer-planets-uranus-neptune-pluto': outerPlanets,
  'intercepted-signs-in-birth-chart': intercepted,
  'mercury-retrograde-meaning': mercuryRetrograde,
  'retrograde-planet-in-birth-chart': retrogradePlanets,
  'how-to-read-your-birth-chart': readYourChart,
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
/** Finished lessons get the shared spacing (.aspage), with or without a moving picture. */
export const isDecorated = (slug: string) => slug in DECOR
