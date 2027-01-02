import { nowRows, splitTitle } from '@/lib/articles-list'

const posts = [
  { slug: 'capricorn-season-2026', title: 'Capricorn Season 2026: Dates, Sky Events and Meaning' },
  { slug: 'aquarius-season-2027', title: 'Aquarius Season 2027: Dates, Sky Events and Meaning' },
  { slug: 'aries-season-2026-what-to-expect', title: 'Aries Season 2026: Dates, Sky Events and Meaning' },
  { slug: 'pisces-season-2027', title: 'Pisces Season 2027: Dates, Sky Events and Meaning' },
  { slug: 'mercury-retrograde-meaning', title: 'Mercury Retrograde 2027: Dates and What It Means' },
]
const sky = (sun: string, sunChange: string, retro: boolean, station: string) => ({
  bodies: [{ id: 'SUN', name: 'Sun', sign: sun, degree: 1, minute: 0, retro: false }, { id: 'MERCURY', name: 'Mercury', sign: sun, degree: 1, minute: 0, retro }],
  events: [
    { iso: sunChange, when: '', kind: 'ingress' as const, body: 'SUN', title: '', href: '' },
    { iso: station, when: '', kind: 'station' as const, body: 'MERCURY', title: '', href: '' },
  ],
})

test('this season, the next one, and Mercury, across a new year', () => {
  expect(nowRows(sky('Capricorn', '2027-01-20T21:30:00Z', false, '2027-02-09T17:36:00Z'), posts)).toEqual([
    { href: '/blog/capricorn-season-2026', title: 'Capricorn season', sub: 'Now, until January 20' },
    { href: '/blog/aquarius-season-2027', title: 'Aquarius season', sub: 'Starts January 20' },
    { href: '/blog/mercury-retrograde-meaning', title: 'Mercury retrograde', sub: 'Starts February 9' },
  ])
})
test('a post for last year is left out, and a running retrograde says so', () => {
  expect(nowRows(sky('Pisces', '2027-03-20T20:25:00Z', true, '2027-03-03T12:00:00Z'), posts).map(r => `${r.title}: ${r.sub}`))
    .toEqual(['Pisces season: Now, until March 20', 'Mercury retrograde: Now, until March 3'])
})
test('titles split at the colon', () => {
  expect(splitTitle('Mars Retrograde: When Drive Turns Inward')).toEqual({ title: 'Mars Retrograde', sub: 'When Drive Turns Inward' })
  expect(splitTitle(posts[0].title)).toEqual({ title: 'Capricorn Season 2026', sub: '' })
  expect(splitTitle('Common Astrology Myths Debunked')).toEqual({ title: 'Common Astrology Myths Debunked', sub: '' })
})
