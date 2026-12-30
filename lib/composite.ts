import { SIGN_NAMES } from '@/lib/redesign/astro'
import { around, f, mod, near } from '@/lib/timing-sky'

// Lesson 46 (composite charts): Paul Newman's and Joanne Woodward's planets from the site's own engine (12/30/2026; both birth times AA).
export const HIS = '#C3CBFF', HERS = '#F4C04E'
/** The point halfway between two places, the short way around. */
export const halfway = (a: number, b: number) => mod(a + near(b, a) / 2)
export const signOf = (lon: number) => SIGN_NAMES[Math.floor(mod(lon) / 30)]
export const degOf = (lon: number) => Math.floor(mod(lon) % 30)
type Spot = [number, number, 'start' | 'middle' | 'end']
export interface Pair { id: string; his: number; hers: number; title: string; text: string; hisAt: Spot; hersAt: Spot; allAt: Spot; allR: number }
export const PAIRS: Pair[] = [
  { id: 'SUN', his: 306.03, hers: 338.05, hisAt: [212, 147, 'start'], hersAt: [160, 60, 'start'], allAt: [194, 108, 'start'], allR: 78,
    title: 'What the two of them are about', text: 'In Aquarius, it\u2019s read as two good friends who do things their own way.' },
  { id: 'MOON', his: 331.65, hers: 324.87, hisAt: [195, 147, 'start'], hersAt: [186, 71, 'start'], allAt: [142, 79, 'end'], allR: 108,
    title: 'What they need to feel at home', text: 'Here it\u2019s read as a home with a lot of room in it, where each of them can have a life of their own.' },
  { id: 'VENUS', his: 284.41, hers: 343.08, hisAt: [226, 153, 'start'], hersAt: [150, 61, 'start'], allAt: [207, 78, 'start'], allR: 108,
    title: 'How they show love', text: 'Neither of them has Venus in Aquarius. Halfway can land in a sign that\u2019s new to both.' },
  { id: 'MARS', his: 23.64, hers: 316.03, hisAt: [168, 170, 'start'], hersAt: [200, 89, 'start'], allAt: [111, 104, 'end'], allR: 96,
    title: 'How they go after things', text: 'His Mars is in Aries, a sign that charges ahead. Together, it\u2019s Pisces, which feels its way.' },
]

/** The lesson's two Suns: there are always two halfway points, and the near one counts. Drawn as text for the article. */
export function twoHalfways(): string {
  const pt = around(45), R = 92, [a, b, m, far] = [10, 80, 45, 225].map(l => pt(l, R))
  const sun = ([x, y]: number[], r: number, color: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/><svg x="${f(x - r * 0.68)}" y="${f(y - r * 0.68)}" width="${f(r * 1.36)}" height="${f(r * 1.36)}" viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round"><use href="/icons.svg?v=2#sun"></use></svg>`
  const say = (x: number, y: number, at: string, words: string, color: string) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${at}" font-size="16" font-weight="700" fill="${color}">${words}</text>`
  return `<figure class="tmfig"><figcaption>Two Suns, and the two points halfway between them</figcaption><svg viewBox="0 42 360 264" role="img" aria-label="One Sun at 10 degrees of Aries and one at 20 degrees of Gemini. The near halfway point is 15 degrees of Taurus. The far one, 15 degrees of Scorpio, isn\u2019t used."><circle cx="180" cy="180" r="${R}" fill="none" stroke="#33407F" stroke-width="3"/><path d="M${a.join(' ')}A${R} ${R} 0 0 0 ${b.join(' ')}" fill="none" stroke="#fff" stroke-width="5"/>${sun(a, 16, HIS)}${sun(b, 16, HERS)}${sun(m, 20, '#fff')}<circle cx="${far[0]}" cy="${far[1]}" r="14" fill="var(--sky)" stroke="#A3AACB" stroke-width="2" stroke-dasharray="4 4"/>${say(a[0] + 24, a[1] + 5, 'start', '10\u00b0 Aries', HIS)}${say(b[0] - 24, b[1] + 5, 'end', '20\u00b0 Gemini', HERS)}${say(180, 60, 'middle', '15\u00b0 Taurus', '#fff')}${say(180, 152 + 28, 'middle', '35\u00b0 each way', 'var(--sub)')}${say(180, 303, 'middle', 'The far side, not used', '#A3AACB')}</svg></figure>`
}
