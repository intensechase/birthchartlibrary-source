import { decorate } from '@/lib/blog/lesson-decor'
import { BODIES, houseOf, signOf } from '@/lib/birth-sky'
import { FRIDA, HANKS, INVENTED, LIT, STREEP, type StillChart } from '@/lib/read-chart'
import { ELEMENT_OF, SIGN_NAMES } from '@/lib/redesign/astro'

const SLUG = 'how-to-read-your-birth-chart'
const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const lon = Object.fromEntries(BODIES.map(b => [b.id, b.lon]))
const m360 = (x: number) => ((x % 360) + 360) % 360
const inHouse = (k: StillChart, l: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].find(h => m360(l - k.cusps[h]) < m360(k.cusps[h % 12 + 1] - k.cusps[h]))
// The site's own numbers (chart_data): place in the zodiac, and house.
const HANKS_AT: Record<string, [number, number]> = { SUN: [107.48, 10], MOON: [129.87, 11], MERCURY: [95.79, 10], VENUS: [82.84, 10], MARS: [347.34, 6], JUPITER: [150.36, 12], SATURN: [236.52, 3], URANUS: [121.65, 11], NEPTUNE: [207.64, 2], PLUTO: [146.99, 12] }
const STREEP_AT: Record<string, [number, number]> = { SUN: [90.717, 11], MOON: [44.39, 10], MERCURY: [70.29, 11], VENUS: [108.42, 12], MARS: [68.83, 11], JUPITER: [300.53, 6], SATURN: [151.57, 2], URANUS: [90.735, 11], NEPTUNE: [192.4, 3], PLUTO: [134.85, 1] }

describe('still charts', () => {
  const cases: [string, StillChart, Record<string, [number, number]>][] = [
    ['Frida Kahlo', FRIDA, Object.fromEntries(BODIES.map(b => [b.id, [b.lon, houseOf(b.lon)]]))],
    ['Tom Hanks', HANKS, HANKS_AT], ['Meryl Streep', STREEP, STREEP_AT],
  ]
  it.each(cases)('draws every planet of %s in its own sign and house', (_n, k, real) => {
    expect(Object.keys(k.place).sort()).toEqual(Object.keys(real).sort())
    for (const id of Object.keys(real)) {
      expect([id, signOf(k.place[id][0]), inHouse(k, k.place[id][0])]).toEqual([id, signOf(real[id][0]), real[id][1]])
      expect(Math.abs(k.place[id][0] - real[id][0])).toBeLessThan(7)
    }
  })
  it('draws the invented chart the way the lesson describes it', () => {
    const at = (id: string) => [SIGN_NAMES[signOf(INVENTED.place[id][0])], inHouse(INVENTED, INVENTED.place[id][0])]
    expect([SIGN_NAMES[signOf(INVENTED.asc)], at('SUN'), at('MOON'), at('MARS')]).toEqual(['Aries', ['Capricorn', 10], ['Cancer', 4], ['Capricorn', 10]])
  })
})

describe('how to read your chart', () => {
  it('says true things about her chart', () => {
    const sign = (id: string) => SIGN_NAMES[signOf(lon[id])]
    expect([sign('SUN'), sign('MOON'), houseOf(lon.MOON), houseOf(lon.SUN)]).toEqual(['Cancer', 'Taurus', 10, 11])
    expect(Math.abs(lon.MARS - lon.SUN - 180)).toBeLessThan(0.1)
    expect(BODIES.filter(b => sign(b.id) === 'Cancer').map(b => b.id)).toEqual(['SUN', 'JUPITER', 'NEPTUNE'])
    const n = (e: string) => BODIES.filter(b => ELEMENT_OF[sign(b.id)] === e).length
    expect([n('Water'), n('Earth'), n('Air'), n('Fire')]).toEqual([4, 3, 2, 1])
  })
  const heads = ['Before You Start', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `Step ${i}: x`), 'A Reading Order']
  const article = '<p>Intro.</p><p>Open your chart before you start. It is free.</p>' + heads.map((h, i) => `<h2>${h}</h2><p>Body ${i}.</p>`).join('')
  it('folds the ten steps and keeps every heading and paragraph', () => {
    const out = decorate(SLUG, article)
    expect(out.match(/<details/g)).toHaveLength(LIT.length)
    heads.forEach((h, i) => { expect(text(out)).toContain(h); expect(text(out)).toContain(`Body ${i}.`) })
  })
  it('moves the chart paragraph into the first step, once', () => {
    const out = decorate(SLUG, article)
    expect(out.match(/Open your chart before you start/g)).toHaveLength(1)
    expect(out.indexOf('Open your chart before')).toBeGreaterThan(out.indexOf('Before You Start'))
  })
  it('leaves the article alone when the steps no longer line up', () => {
    const odd = article.replace('Step 4: x', 'Something else')
    expect(decorate(SLUG, odd)).toBe(odd)
  })
})
