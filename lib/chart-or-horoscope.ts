import { DISC, ELEMENT_OF, GROUP_COLOR } from '@/lib/redesign/astro'

// Lesson 2, birth chart vs horoscope (1/1/2027). The stills are text, so the article needs no script for them.
// Days count from the day Mars enters Leo on an ordinary trip (June 2021); scripts/check-chart-or-horoscope.ts checks them.
export const LEOS = [
  { name: 'Mick Jagger', slug: 'mick-jagger', sun: 2.17, day: 4 },
  { name: 'Dua Lipa', slug: 'dua-lipa', sun: 28.42, day: 46 },
]
export const ROWS: [string, string, string][] = [
  ['Her Sun sign', 'Cancer', 'Cancer'],
  ['Her Moon sign', 'Taurus', 'can\u2019t know'],
  ['Her rising sign', 'Leo', 'can\u2019t know'],
  ['Her houses', 'all twelve', 'can\u2019t know'],
  ['Today\u2019s sky', 'not in it', 'new every day'],
]
const f = (n: number) => Math.round(n * 10) / 10
const INK = '#12162E', WHITE = '#EEF0FA', SUB = '#A3AACB', LEFT = 24, WIDE = 312
const x = (deg: number) => f(LEFT + (deg / 30) * WIDE)
const glyph = (id: string, cx: number, cy: number, s: number, c: string) => `<svg x="${f(cx - s / 2)}" y="${f(cy - s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id}"></use></svg>`
const coin = (id: string, cx: number, cy: number, r: number, c: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>${glyph(id, cx, cy, r * 1.35, INK)}`

/** Mars crossing Leo: near one Sun within days, and the other six weeks later. */
export function twoLeos(): string {
  const leo = GROUP_COLOR[ELEMENT_OF.Leo]
  const strip = (hit: number) => {
    const y = 74, p = LEOS[hit], at = x(p.sun), end = hit ? 'end' : 'start', edge = hit ? LEFT + WIDE : LEFT
    return `<svg viewBox="0 0 360 128" role="img" aria-label="About day ${p.day}: Mars reaches ${p.name}\u2019s Sun, at ${Math.floor(p.sun)} degrees Leo.">` +
      `<rect x="${LEFT - 14}" y="${y - 20}" width="${WIDE + 28}" height="40" rx="12" fill="${leo}" opacity=".28"/>${glyph('leo', 180, y, 24, leo)}` +
      LEOS.map((q, i) => i === hit ? '' : `<g opacity=".45">${coin('sun', x(q.sun), y, 14, DISC.SUN)}</g>`).join('') +
      `<circle cx="${at}" cy="${y}" r="23" fill="${DISC.SUN}" opacity=".35"/><path d="M${at} 36V${y}" stroke="${DISC.MARS}" stroke-width="3"/>${coin('sun', at, y, 15, DISC.SUN)}${coin('mars', at, 21, 18, DISC.MARS)}` +
      `<text x="${hit ? at - 28 : at + 28}" y="28" text-anchor="${end}" font-size="18" font-weight="700" fill="${WHITE}">About day ${p.day}</text>` +
      `<text x="${edge}" y="118" text-anchor="${end}" font-size="17" font-weight="700" fill="${DISC.SUN}">${p.name}<tspan font-weight="400" font-size="15" fill="${SUB}"> Sun at ${Math.floor(p.sun)} degrees</tspan></text></svg>`
  }
  const link = (p: typeof LEOS[number]) => `<a href="/celebrity-birth-charts/${p.slug}">${p.name}</a>`
  return `<figure class="chtwo"><figcaption>Two Leos, one horoscope: ${link(LEOS[0])} and ${link(LEOS[1])}. He was born near the start of Leo and she was born near the end, so Mars gets to them weeks apart. Day 1 is the day it enters Leo.</figcaption>${strip(0)}${strip(1)}</figure>`
}

/** "Hour watcher": the Sun coming up on the horizon. */
export const SUNRISE = `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 5v3M4.5 9.5l2 2M19.5 9.5l-2 2"/></svg>`

/** The article's own comparison: the chart is the landscape, the column is the weather. */
export function landAndWeather(): string {
  const hills = `<path d="M8 76L66 20L96 50L124 26L192 76Z" fill="${GROUP_COLOR.Earth}" opacity=".85"/><path d="M8 76L66 20L82 36L50 76Z" fill="${INK}" opacity=".22"/>`
  const cloud = `<circle cx="76" cy="30" r="17" fill="${DISC.SUN}"/><path d="M74 62a15 15 0 0 1 2-30a22 22 0 0 1 41-2a16 16 0 0 1 8 32Z" fill="#C3CBFF"/>${[84, 102, 120].map(a => `<path d="M${a} 69l-5 11" stroke="${GROUP_COLOR.Water}" stroke-width="4" stroke-linecap="round"/>`).join('')}`
  const tile = (pic: string, b: string, s: string) => `<div class="dstile"><svg viewBox="0 0 200 84" aria-hidden="true">${pic}</svg><b>${b}</b><small>${s}</small></div>`
  return `<div class="fatwo orpair"><div class="dstiles">${tile(hills, 'Birth chart', 'The landscape. It stays.')}${tile(cloud, 'Horoscope', 'The weather. It passes.')}</div></div>`
}
