// "Reviewed <date>" shown under the title of Learn pages (owner 12/7: "I like the idea of a viewed
// on date (recently updated)"). A date goes here ONLY when the page's text was actually fact checked
// that day, never as a routine bump. Blog posts use their own updated_at from the database instead.
// When you review a section: change its date here and log the review in docs/site/5-review-log.md.
// Not listed (not yet rechecked): /interpretations/* entries (pass pending), /compatibility/<pair>.

type Rule = { path: string; exact?: boolean; date: string }

const RULES: Rule[] = [
  { path: '/start', exact: true, date: '2026-12-07' },
  { path: '/learn/practice-basics', exact: true, date: '2027-01-01' },
  { path: '/learn/practice-deeper', exact: true, date: '2027-01-01' },
  { path: '/learn/practice-timing', exact: true, date: '2027-01-01' },
  { path: '/learn/', date: '2026-12-07' },
  { path: '/zodiac-signs', date: '2026-12-07' },
  { path: '/rising-signs', date: '2026-12-20' },
  { path: '/moon-signs', date: '2026-12-07' },
  { path: '/astrology-planets', date: '2026-12-07' },
  { path: '/astrology-houses', date: '2026-12-07' },
  { path: '/astrology-aspects', date: '2026-12-29' },
  { path: '/astrology-interpretations', exact: true, date: '2027-01-01' },
  { path: '/glossary', exact: true, date: '2026-12-07' },
  { path: '/compatibility', exact: true, date: '2026-12-07' },
  { path: '/chinese-zodiac', exact: true, date: '2026-12-07' },
  { path: '/reading-room', exact: true, date: '2026-12-07' },
]

export function reviewedOn(asPath: string): string | null {
  const p = asPath.split(/[?#]/)[0].replace(/\/$/, '') || '/'
  const hit = RULES.find(r => (r.exact ? p === r.path : p === r.path.replace(/\/$/, '') || p.startsWith(r.path.endsWith('/') ? r.path : r.path + '/')))
  return hit?.date ?? null
}

export const longDate = (iso: string) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
