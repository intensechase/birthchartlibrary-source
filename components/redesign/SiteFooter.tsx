import Link from 'next/link'

// Footer for the redesign, grouped by the three pillars plus the site's own pages.
// Trimmed 12/8 (game plan 1d): your chart first, then the library and learning. Pages that left the
// footer stay live and reachable from their section (moon signs from Signs, the interpretations index
// from Planets, Chinese zodiac from every chart's Extras, the sky from /start and your account; almost nobody but the owner opened it, 1/2/2027).
const COLS: { title: string; links: [string, string][] }[] = [
  { title: 'You', links: [['/birth-chart', 'My chart'], ['/calculators/synastry', 'Compare two charts'], ['/calculators/saturn-return', 'Saturn return'], ['/calculators', 'All calculators'], ['/account', 'Your account']] },
  { title: 'Library', links: [['/celebrity-birth-charts', 'Celebrity charts'], ['/born-today', 'Born today'], ['/celebrity-match', 'Celebrity twins'], ['/love/celebrity-couples', 'Famous couples']] },
  { title: 'Learn', links: [['/start', 'Start here'], ['/zodiac-signs', 'Signs'], ['/rising-signs', 'Rising signs'], ['/astrology-planets', 'Planets'], ['/astrology-houses', 'Houses'], ['/astrology-aspects', 'Aspects'], ['/compatibility', 'Sign compatibility'], ['/glossary', 'Glossary'], ['/blog', 'Articles']] },
  { title: 'About', links: [['/about', 'About the library'], ['/method', 'How charts are made'], ['/method#sources', 'Our sources'], ['/photo-credits', 'Photo credits'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/terms', 'Terms']] },
]

export default function SiteFooter() {
  return (
    <footer className="rdp rdp-foot">
      <div className="in">
        {COLS.map(c => (
          <div key={c.title}>
            <h2>{c.title}</h2>
            <ul>{c.links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </div>
        ))}
        <p className="fine">Birth Chart Library. Charts from the Swiss Ephemeris; birth data from public records and published sources. Readings are for entertainment, not medical, legal or financial advice. <a className="tlink" href="https://github.com/intensechase/birthchartlibrary-source" target="_blank" rel="noopener noreferrer">Source code</a> under AGPL-3.0.</p>
      </div>
    </footer>
  )
}
