import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'

// Lesson 43: the progressed Moon of the article's example, born June 5, 1995, 8:00 a.m. in New York. One day after birth stands for one year.
// From the site's own engine; scripts/check-progressed-moon.ts compares them.
/** Where the Moon was each day after the birth, so each year of age. Counted on past 360. */
export const YEARLY = [153.3, 166.1, 179.3, 192.9, 207, 221.5, 236.3, 251.5, 266.8, 282, 297, 311.6, 325.8, 339.5, 352.8, 365.6, 378, 390.2, 402.2, 414.1, 425.9, 437.7, 449.5, 461.4, 473.4, 485.6, 497.8, 510.2, 522.8, 535.7, 548.9, 562.4, 576.2, 590.5, 605.2, 620.1, 635.2, 650.4, 665.4, 680.1, 694.3, 708.1, 721.4, 734.3, 746.8, 758.9, 770.9, 782.8, 794.6, 806.4, 818.3, 830.3, 842.5, 854.8, 867.3, 879.9, 892.8, 905.8, 919, 932.6, 946.4, 960.5, 974.8, 989.5, 1004.3, 1019.1, 1033.8, 1048.3, 1062.5, 1076.3, 1089.6, 1102.4, 1115, 1127.2, 1139.2, 1151.1, 1162.9, 1174.8, 1186.7, 1198.9, 1211.2, 1223.7, 1236.5, 1249.5, 1262.6, 1276, 1289.5, 1303.2, 1317.1, 1331.2, 1345.4]
/** The age at each sign change: Libra first, then on around the zodiac. */
export const ENTERS = [2.05, 4.21, 6.24, 8.21, 10.2, 12.3, 14.56, 16.98, 19.5, 22.04, 24.54, 26.98, 29.33, 31.55, 33.65, 35.66, 37.64, 39.69, 41.89, 44.26, 46.77, 49.3, 51.8, 54.22, 56.56, 58.81, 60.97, 63.04, 65.06, 67.12, 69.28, 71.6, 74.07, 76.6, 79.09, 81.49, 83.8, 86.04]
export const HOME = YEARLY[0], LAST = 84, OPEN = 30
export const RETURNS = [27.24, 54.48, 81.75]
export const lonAt = (age: number) => { const i = Math.min(YEARLY.length - 2, Math.floor(age)); return YEARLY[i] + (YEARLY[i + 1] - YEARLY[i]) * (age - i) }
export function ageAt(lon: number): number {
  const i = Math.max(0, YEARLY.findIndex((v, n) => v <= lon && YEARLY[n + 1] > lon))
  return i + (lon - YEARLY[i]) / (YEARLY[i + 1] - YEARLY[i])
}
export const CHAPTERS = ENTERS.map((to, i) => ({ sign: (5 + i) % 12, from: i ? ENTERS[i - 1] : 0, to }))
export const chapterAt = (age: number) => CHAPTERS.find(c => age < c.to)!
export const span = (c: { from: number; to: number }) => `${c.from ? `Age ${Math.floor(c.from)}` : 'Birth'} to ${c.from ? '' : 'age '}${Math.floor(c.to)}`
export const tint = (sign: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[sign]]]
/** What each chapter is about, in a line. Aries, Taurus, Libra, and Scorpio are the article's own. */
export const LINES = [
  'A push to start things and do them your own way.', 'Slowing down, comfort, and building something steady.', 'Curious and restless, with a lot to talk about.',
  'Home, family, and feeling safe come first.', 'Wanting to be seen, to play, and to make things.', 'Sorting, fixing, and being useful.',
  'Balance and partners come first.', 'Depth and strong feeling. Little stays on the surface.', 'Wanting room to roam and something to believe in.',
  'Work, goals, and standing on your own.', 'Friends, ideas, and some distance from the past.', 'Quiet, dreams, and letting things finish.',
]

/** The thirty days that stand for thirty years, as a calendar. Text only, so the article needs no script for it. */
export function thirtyDays(): string {
  const day = (n: number) => new Date(Date.UTC(1995, 5, 5 + n)), cells = Array.from({ length: 31 }, (_, n) => {
    const d = day(n).getUTCDate(), month = n === 0 ? 'June' : d === 1 ? 'July' : ''
    return `<td${n === 0 || n === 30 ? ' class="on"' : ''}>${month ? `<small>${month}</small>` : ''}${d}</td>`
  })
  const all = [...Array(day(0).getUTCDay()).fill('<td class="no"></td>'), ...cells], rows: string[] = []
  while (all.length) rows.push(`<tr>${all.splice(0, 7).join('')}</tr>`)
  return `<figure class="pmcal"><figcaption>June 5 is the birth. Count 30 days for 30 years, and you land on July 5.</figcaption><table aria-label="June 5 to July 5, 1995"><tbody>${rows.join('')}</tbody></table></figure>`
}
