import { SIGN_NAMES } from '@/lib/redesign/astro'
import { chartBase, chartPicture, type StillChart } from '@/lib/read-chart'
import { MONTHS } from '@/lib/north-node'

// Lesson 31, Lilith (owner 1/1, version A of three): every time mean Lilith changes sign, 1900 to 2035 (UT), and the sign it enters.
// From the site's engine: the mean point, as on chart pages. It never turns back. Check with scripts/check-lilith.ts.
export const CHANGES: [string, number][] = [
  ['1900-01-01', 5], ['1900-08-18T03:23', 6], ['1901-05-14T10:41', 7], ['1902-02-09T04:31', 8], ['1902-11-05T13:24', 9], ['1903-07-31T09:52', 10],
  ['1904-04-25T13:42', 11], ['1905-01-21T07:24', 0], ['1905-10-17T19:51', 1], ['1906-07-12T16:43', 2], ['1907-04-07T16:51', 3],
  ['1908-01-03T09:50', 4], ['1908-09-29T01:30', 5], ['1909-06-23T23:01', 6], ['1910-03-19T19:21', 7], ['1910-12-15T11:12', 8],
  ['1911-09-11T05:59', 9], ['1912-06-05T04:33', 10], ['1913-02-28T21:19', 11], ['1913-11-26T11:48', 0], ['1914-08-23T09:45', 1],
  ['1915-05-18T09:55', 2], ['1916-02-10T23:29', 3], ['1916-11-07T12:25', 4], ['1917-08-04T13:40', 5], ['1918-04-29T15:53', 6],
  ['1919-01-23T02:39', 7], ['1919-10-20T13:47', 8], ['1920-07-16T18:15', 9], ['1921-04-10T22:48', 10], ['1922-01-04T07:01', 11],
  ['1922-10-01T15:54', 0], ['1923-06-28T23:18', 1], ['1924-03-23T06:11', 2], ['1924-12-16T11:54', 3], ['1925-09-12T18:01', 4],
  ['1926-06-10T03:49', 5], ['1927-03-05T13:04', 6], ['1927-11-28T16:22', 7], ['1928-08-24T19:20', 8], ['1929-05-22T07:08', 9],
  ['1930-02-14T18:59', 10], ['1930-11-09T20:11', 11], ['1931-08-06T19:54', 0], ['1932-05-03T09:29', 1], ['1933-01-27T00:22', 2],
  ['1933-10-21T23:53', 3], ['1934-07-18T20:27', 4], ['1935-04-15T11:38', 5], ['1936-01-09T06:02', 6], ['1936-10-03T04:19', 7],
  ['1937-06-29T21:47', 8], ['1938-03-27T14:20', 9], ['1938-12-21T12:30', 10], ['1939-09-15T09:54', 11], ['1940-06-11T00:11', 0],
  ['1941-03-08T17:40', 1], ['1941-12-02T19:32', 2], ['1942-08-27T16:13', 3], ['1943-05-24T03:02', 4], ['1944-02-18T20:50', 5],
  ['1944-11-14T02:11', 6], ['1945-08-08T22:21', 7], ['1946-05-05T05:23', 8], ['1947-01-30T23:02', 9], ['1947-10-27T07:43', 10],
  ['1948-07-21T03:47', 11], ['1949-04-16T07:00', 0], ['1950-01-12T00:14', 1], ['1950-10-08T12:18', 2], ['1951-07-03T08:50', 3],
  ['1952-03-28T08:25', 4], ['1952-12-24T01:06', 5], ['1953-09-19T16:43', 6], ['1954-06-14T14:19', 7], ['1955-03-10T10:30', 8],
  ['1955-12-06T02:29', 9], ['1956-08-31T21:41', 10], ['1957-05-26T20:47', 11], ['1958-02-19T13:46', 0], ['1958-11-17T04:40', 1],
  ['1959-08-14T03:18', 2], ['1960-05-08T04:04', 3], ['1961-01-31T17:54', 4], ['1961-10-29T07:07', 5], ['1962-07-26T08:49', 6],
  ['1963-04-20T11:14', 7], ['1964-01-13T21:57', 8], ['1964-10-10T08:53', 9], ['1965-07-07T13:19', 10], ['1966-04-01T17:34', 11],
  ['1966-12-26T01:22', 0], ['1967-09-22T09:39', 1], ['1968-06-18T16:42', 2], ['1969-03-13T23:10', 3], ['1969-12-07T04:26', 4],
  ['1970-09-03T09:58', 5], ['1971-05-31T19:35', 6], ['1972-02-24T04:46', 7], ['1972-11-18T07:57', 8], ['1973-08-15T10:44', 9],
  ['1974-05-12T22:48', 10], ['1975-02-05T11:06', 11], ['1975-10-31T12:33', 0], ['1976-07-27T12:31', 1], ['1977-04-24T02:41', 2],
  ['1978-01-17T18:17', 3], ['1978-10-12T18:09', 4], ['1979-07-09T15:03', 5], ['1980-04-05T06:42', 6], ['1980-12-30T01:35', 7],
  ['1981-09-23T23:55', 8], ['1982-06-20T17:23', 9], ['1983-03-18T09:54', 10], ['1983-12-12T08:03', 11], ['1984-09-05T05:04', 0],
  ['1985-06-01T18:54', 1], ['1986-02-27T11:55', 2], ['1986-11-23T13:30', 3], ['1987-08-18T09:41', 4], ['1988-05-13T19:54', 5],
  ['1989-02-08T13:16', 6], ['1989-11-04T18:29', 7], ['1990-07-30T14:29', 8], ['1991-04-25T21:11', 9], ['1992-01-21T14:49', 10],
  ['1992-10-16T23:49', 11], ['1993-07-11T20:11', 0], ['1994-04-06T23:29', 1], ['1995-01-02T17:09', 2], ['1995-09-29T05:52', 3],
  ['1996-06-23T02:58', 4], ['1997-03-19T02:49', 5], ['1997-12-14T20:00', 6], ['1998-09-10T12:10', 7], ['1999-06-05T10:08', 8],
  ['2000-02-29T06:21', 9], ['2000-11-25T22:27', 10], ['2001-08-22T17:44', 11], ['2002-05-17T16:44', 0], ['2003-02-10T09:21', 1],
  ['2003-11-07T23:50', 2], ['2004-08-03T22:09', 3], ['2005-04-28T22:31', 4], ['2006-01-22T11:47', 5], ['2006-10-20T00:24', 6],
  ['2007-07-17T01:49', 7], ['2008-04-10T04:01', 8], ['2009-01-03T14:23', 9], ['2009-10-01T00:59', 10], ['2010-06-28T05:35', 11],
  ['2011-03-23T10:03', 0], ['2011-12-16T17:56', 1], ['2012-09-12T02:21', 2], ['2013-06-09T10:01', 3], ['2014-03-04T17:02', 4],
  ['2014-11-27T22:41', 5], ['2015-08-25T04:35', 6], ['2016-05-21T14:52', 7], ['2017-02-14T00:32', 8], ['2017-11-09T03:58', 9],
  ['2018-08-06T06:54', 10], ['2019-05-03T19:12', 11], ['2020-01-27T07:36', 0], ['2020-10-21T08:51', 1], ['2021-07-18T08:30', 2],
  ['2022-04-14T22:22', 3], ['2023-01-08T13:42', 4], ['2023-10-03T13:02', 5], ['2024-06-29T09:20', 6], ['2025-03-27T00:30', 7],
  ['2025-12-20T19:12', 8], ['2026-09-14T17:05', 9], ['2027-06-11T10:07', 10], ['2028-03-08T02:27', 11], ['2028-12-02T00:50', 0],
  ['2029-08-26T21:50', 1], ['2030-05-23T11:40', 2], ['2031-02-18T04:59', 3], ['2031-11-14T07:11', 4], ['2032-08-08T03:46', 5],
  ['2033-05-04T14:17', 6], ['2034-01-30T08:12', 7], ['2034-10-26T14:05', 8], ['2035-07-21T10:29', 9],
]
const f = (n: number) => Math.round(n * 10) / 10
const TIMES = CHANGES.map(([d, sign]) => ({ t: Date.parse(d.length > 10 ? `${d}Z` : d), sign }))
export const FIRST = 1900, LAST = 2030, START = 1988 * 12
const at = (t: number) => TIMES.reduce((n, c, i) => (c.t <= t ? i : n), 0)
export const signAt = (t: number) => TIMES[at(t)].sign
/** Its place in the zodiac, evened out between sign changes. */
export function lonAt(t: number): number {
  const i = Math.max(1, at(t)) // the first stay began before 1900, so it is counted back from the first change
  return TIMES[i].sign * 30 + (30 * (t - TIMES[i].t)) / (TIMES[i + 1].t - TIMES[i].t)
}
const long = (t: number) => { const d = new Date(t); return `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCDate()}, ${d.getUTCFullYear()}` }

export interface LilithMonth { lon: number; signs: number[]; note: string; stay: string }
/** What a birth month gives (month counted from year 0). Two signs when Lilith changed during it. */
export function lilithMonth(m: number): LilithMonth {
  const a = Date.UTC(Math.floor(m / 12), m % 12, 1), z = Date.UTC(Math.floor(m / 12), m % 12 + 1, 1)
  // Times are UT, so a change up to 12 hours into the next month is still this month's last day in the Americas (September 30, 2009).
  const i = at(a), hit = TIMES[i + 1].t < z + 432e5 ? TIMES[i + 1] : null, one = SIGN_NAMES[TIMES[i].sign]
  const day = hit ? `${MONTHS[m % 12]} ${new Date(Math.min(hit.t, z - 1)).getUTCDate()}` : ''
  return {
    lon: lonAt((a + z) / 2), signs: hit ? [TIMES[i].sign, hit.sign] : [TIMES[i].sign],
    note: hit ? `${one} before ${day}, and ${SIGN_NAMES[hit.sign]} after it. Born that day? Your chart will tell you.` : '',
    stay: hit ? '' : i ? `In ${one} from ${long(TIMES[i].t)} to ${long(TIMES[i + 1].t)}` : `In ${one} until ${long(TIMES[1].t)}`,
  }
}
/** The month in the middle of the nearest stay in a sign. */
export function monthIn(sign: number, near: number): number {
  return TIMES.slice(1, -1).map((c, i) => ({ sign: c.sign, d: new Date((c.t + TIMES[i + 2].t) / 2) })).filter(s => s.sign === sign)
    .map(s => s.d.getUTCFullYear() * 12 + s.d.getUTCMonth()).filter(m => m < (LAST + 1) * 12)
    .reduce((best, m) => (Math.abs(m - near) < Math.abs(best - near) ? m : best))
}

/** One line for each sign. Aries, Cancer, Virgo, Scorpio, and Aquarius follow the article; the other seven
 * join the article's "refusal" to our sign notes (Astrology 101, library/signs); compared with Cafe Astrology afterward (1/1). */
export const LINES = [
  'Read as refusing to ask permission, especially to act on your own impulses.',
  'Read as refusing to be rushed, or to feel guilty about comfort and nice things.',
  'Read as refusing to stay quiet, even when judged for one question or one joke too many.',
  'Read as tension around caretaking: always giving care, or feeling judged for needing it.',
  'Read as refusing to dim: judged for wanting attention, and wanting it anyway.',
  'Read as resisting other people\u2019s perfect standards, or being exacting and unapologetic.',
  'Read as refusing to keep the peace by swallowing what you want.',
  'Read as intensity around sex, secrecy, and power, with an unsettling directness.',
  'Read as refusing to be told what to believe, or how far you can go.',
  'Read as refusing to apologize for ambition, or for wanting respect.',
  'Read as refusing to conform to the group, even a group of nonconformists.',
  'Read as refusing to toughen up: judged as too sensitive, and staying open anyway.',
]

// Stills, drawn as text so the article needs no script for them.
export const LILAC = '#C3CBFF'
/** The chart wheel's own Lilith symbol, on a 24 grid. */
export const SYMBOL = 'M10 2.5A6.2 6.2 0 0 1 10 14.5A7.5 7.5 0 0 0 10 2.5ZM12 14.5V22M8.5 18.5H15.5'
export const symbol = `<svg viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${SYMBOL}"/></svg>`
/** Mean and true Lilith: one moves smoothly forward, the other swings back and forth around it. */
export function twoLiliths(): string {
  const pts = (w: number) => Array.from({ length: 67 }, (_, i) => `${f(14 + i * 2)} ${f(70 - i * 0.85 - w * Math.sin((i * 2 * Math.PI) / 16.5))}`).join('L')
  const pic = (w: number, c: string) => `<svg viewBox="0 0 160 84" aria-hidden="true">${w ? `<path d="M${pts(0)}" fill="none" stroke="#59639F" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>` : ''}<path d="M${pts(w)}" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  return `<div class="fatwo orpair"><div class="dstiles"><div class="dstile">${pic(0, LILAC)}<b>Mean Lilith</b><small>Smooth, always forward. Our charts use this one.</small></div><div class="dstile">${pic(11, '#8791CF')}<b>True Lilith</b><small>Swings back and forth</small></div></div></div>`
}
/** Goldie Hawn, born November 21, 1945, 9:20 a.m., Washington, D.C., rated AA. Cusps and places from the site's engine (chart_data, 1/1). */
export const HAWN_LILITH = 221.69, HAWN_VENUS = 221.64
export const HAWN: StillChart = {
  id: 'gh', who: 'Goldie Hawn\u2019s birth chart', asc: 267.91, riseY: 207,
  cusps: [0, 267.91, 305.07, 345.48, 19.7, 46, 67.57, 87.91, 125.07, 165.48, 199.7, 226, 247.57],
  place: { SUN: [239.5, 113], MOON: [86.4, 113], MERCURY: [260.7, 113], VENUS: [225, 85], MARS: [122.1, 88], JUPITER: [198.3, 113], SATURN: [114.7, 113], URANUS: [76.1, 92], NEPTUNE: [187.9, 90], PLUTO: [131.8, 113] },
}
export function hawnLilith(): string {
  const a = ((180 + HAWN_LILITH - HAWN.asc) * Math.PI) / 180, x = f(180 + 117 * Math.cos(a)), y = f(180 - 117 * Math.sin(a))
  const mark = `<g transform="translate(${x} ${y})"><circle r="17" fill="${LILAC}" stroke="#141935" stroke-width="2"/><svg x="-12" y="-12" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#12162E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${SYMBOL}"/></svg></g>`
  return `${chartBase(HAWN)}<figure class="rcpic ecfrida">${chartPicture(HAWN, { house: 10, signs: ['Scorpio'], planets: ['VENUS'], cap: '<b>Lilith in Goldie Hawn\u2019s chart</b>Her Lilith is in Scorpio, in the 10th house, right beside Venus. That\u2019s all three things to look at: the sign, the house, and what\u2019s close.' })
    .replace('</svg><figcaption>', () => `${mark}</svg><figcaption>`)}</figure>`
}
