import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import Icon from '@/components/Icon'
import { hitHref, type SearchHit } from '@/lib/search-hit'
import AskToAdd from './AskToAdd'
import { LIBRARY_SIZE } from '@/lib/count-label'
import { OWN_CHART_EVENT, purgeKept } from '@/lib/kept-chart'

// Site header for the redesign: three pillars, Library · Learn · My chart (owner,
// 11/19 and 11/23; /birth-chart opens the reader's chart, or the form), and a search that finds people only. When no person matches, one line
// points to the matching sign, planet or term (structure notes, Issue 3).
const PILLARS: { label: string; href: string; match: string[] }[] = [
  { label: 'Library', href: '/celebrity-birth-charts', match: ['/celebrity-birth-charts', '/born-today', '/born-on', '/celebrity-spotlight', '/celebrity-match', '/love/celebrity-couples'] },
  { label: 'Learn', href: '/start', match: ['/start', '/learn', '/zodiac-signs', '/rising-signs', '/moon-signs', '/astrology-', '/interpretations', '/glossary', '/blog', '/compatibility', '/chinese-zodiac', '/horoscope', '/sky', '/reading-room', '/love', '/method'] },
  { label: 'My chart', href: '/birth-chart', match: ['/calculators'] }, // also lit on the reader's own chart
]
// What each one opens (owner 12/30). A link with no address opens the search. The same pages are in the footer.
const MENUS: Record<string, [label: string, href: string | null][]> = {
  Library: [['Browse the library', '/celebrity-birth-charts'], [`Search ${LIBRARY_SIZE} charts`, null], ['Born today', '/born-today'], ['Celebrity twins', '/celebrity-match'], ['Famous couples', '/love/celebrity-couples']],
  Learn: [['Start here', '/start'], ['Signs', '/zodiac-signs'], ['Planets', '/astrology-planets'], ['Houses', '/astrology-houses'], ['Aspects', '/astrology-aspects'], ['Interpretation library', '/astrology-interpretations'], ['Glossary', '/glossary'], ['Articles', '/blog']],
  'My chart': [['Make or open my chart', '/birth-chart'], ['Compare two charts', '/calculators/synastry'], ['Saturn return', '/calculators/saturn-return'], ['All calculators', '/calculators']],
}
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
const PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron']
const ASPECTS = ['conjunction', 'sextile', 'square', 'trine', 'opposition']

const cap = (x: string) => x[0].toUpperCase() + x.slice(1)

// Two or more signs ("leo sun scorpio moon aries rising", "leo scorpio aries"), or
// twin words ("big three", "doppelganger"), open the celebrity twins tool with the
// signs filled in. Signs without a role word are read as Sun, Moon, rising in the
// order typed (owner 12/2: finding your twins by your big three was too hard).
function twinsLink(w: string): { href: string; text: string } | null {
  const any = SIGNS.join('|')
  const typed = SIGNS.map(s => ({ s, at: w.search(new RegExp(`\\b${s}\\b`)) })).filter(x => x.at >= 0).sort((a, b) => a.at - b.at).map(x => x.s)
  if (typed.length < 2 && !/twin|doppel|big ?(3|three)|same (big|signs?|chart)/.test(w)) return null
  // "leo sun" (sign first) or "sun in leo" (role first): read the query both ways and
  // keep the reading that finds more signs; a tie goes to sign first.
  const read = (signFirst: boolean) => {
    const one = (r: string) => {
      const m = w.match(signFirst ? new RegExp(`\\b(${any})\\s+${r}\\b`) : new RegExp(`\\b${r}\\s+(?:is\\s+)?(?:in\\s+|sign\\s+)?(${any})\\b`))
      return m ? m[1] : ''
    }
    return { sun: one('sun'), moon: one('moon'), rising: one('rising') || one('ascendant') }
  }
  const count = (x: { sun: string; moon: string; rising: string }) => [x.sun, x.moon, x.rising].filter(Boolean).length
  const a = read(true), b = read(false)
  let { sun, moon, rising } = count(b) > count(a) ? b : a
  if (!sun && !moon && !rising) [sun, moon, rising] = [typed[0] ?? '', typed[1] ?? '', typed[2] ?? '']
  const qs = new URLSearchParams()
  if (sun) qs.set('sun', sun); if (moon) qs.set('moon', moon); if (rising) qs.set('rising', rising)
  const named = [sun && `${cap(sun)} Sun`, moon && `${cap(moon)} Moon`, rising && `${cap(rising)} rising`].filter(Boolean).join(', ')
  return { href: `/celebrity-match${qs.toString() ? `?${qs}` : ''}`, text: named ? `Find famous people with a ${named}` : 'Find famous people who share your Sun, Moon and rising' }
}

function fallback(q: string): { href: string; text: string } | null {
  const w = q.trim().toLowerCase()
  const t = twinsLink(w); if (t) return t
  if (/saturn.*return|return.*saturn/.test(w)) return { href: '/calculators/saturn-return', text: 'Looking for your Saturn return? Get your dates here' }
  const hit = (list: string[]) => list.find(x => w.includes(x))
  const a = hit(ASPECTS); if (a) return { href: `/astrology-aspects/${a}`, text: `Looking for the term ${a}? Read what it means` }
  const s = hit(SIGNS); if (s) return { href: `/zodiac-signs/${s}`, text: `Looking for ${s[0].toUpperCase() + s.slice(1)}? Read about the sign` }
  const p = hit(PLANETS); if (p) return { href: `/astrology-planets/${p}`, text: `Looking for the ${p[0].toUpperCase() + p.slice(1)}? Read what it means in a chart` }
  if (/rising|ascendant/.test(w)) return { href: '/calculators/rising-sign', text: 'Looking for your rising sign? Work it out here' }
  if (/house/.test(w)) return { href: '/astrology-houses', text: 'Looking for the houses? Read what each one covers' }
  return null
}

// Opens the account, or on a phone (no room for the words) sign in.
function PersonIcon() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8.5" r="3.5" /><path d="M5 19.5c1.2-3.2 3.8-4.8 7-4.8s5.8 1.6 7 4.8" /></svg>
}

export default function SiteHeader({ ownChart = false }: { ownChart?: boolean }) {
  const { asPath } = useRouter()
  const [guestOwn, setGuestOwn] = useState(false)
  useEffect(() => {
    const on = (e: Event) => setGuestOwn((e as CustomEvent<boolean>).detail)
    window.addEventListener(OWN_CHART_EVENT, on)
    return () => window.removeEventListener(OWN_CHART_EVENT, on)
  }, [])
  // A kept chart is deleted on the first page opened after its 7 days.
  useEffect(() => { purgeKept() }, [asPath])
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const nav = useRef<HTMLElement>(null)
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[] | null>(null)
  const input = useRef<HTMLInputElement>(null)
  // Client-visible flag cookie set at sign in (same one the old header read).
  // Not proof of a valid session; /account re-checks and sends to /login.
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  useEffect(() => { setSignedIn(document.cookie.split(';').some(c => c.trim().startsWith('bcl_logged_in='))) }, [asPath])

  useEffect(() => { setOpen(false); setMenu(null); setQ(''); setHits(null) }, [asPath])
  useEffect(() => { if (open) input.current?.focus() }, [open])
  useEffect(() => {
    if (q.trim().length < 2) { setHits(null); return }
    const ctl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/search/celebrities?q=${encodeURIComponent(q.trim())}&library=1`, { signal: ctl.signal })
        .then(r => (r.ok ? r.json() : null))
        .then((rows: SearchHit[] | null) => setHits(Array.isArray(rows) ? rows : null))
        .catch(() => {})
    }, 200)
    return () => { clearTimeout(t); ctl.abort() }
  }, [q])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  // Escape, a tap anywhere else, or tabbing past the last link closes the menu.
  useEffect(() => {
    if (!menu) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { nav.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus(); setMenu(null) } }
    const away = (e: Event) => { if (!nav.current?.contains(e.target as Node)) setMenu(null) }
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', away); document.addEventListener('focusin', away)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away) }
  }, [menu])

  const path = asPath.split('?')[0]
  // Only one section lights: the closest match (couples live under /love but belong to Library).
  const reach = (match: string[]) => Math.max(0, ...match.filter(m => path.startsWith(m)).map(m => m.length))
  const top = Math.max(...PILLARS.map(p => reach(p.match)))
  const fb = hits && hits.length === 0 ? fallback(q) : null

  return (
    <header className="rdp rdp-head">
      <div className="in">
        <Link href="/" className="brand" aria-label="Birth Chart Library, home">
          <img src="/brand/logo.svg" alt="" width={30} height={30} />
          <span>Birth Chart Library</span>
        </Link>
        <nav aria-label="Main" ref={nav}>
          {PILLARS.map(p => (
            <div key={p.label} className="pillar">
            {/* Still a link: before the page is ready, or in a new tab, it goes to the section's own page. */}
            <Link href={p.href} aria-expanded={menu === p.label} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setOpen(false); setMenu(menu === p.label ? null : p.label) }} aria-current={((p.label === 'My chart' && (ownChart || guestOwn)) || (top > 0 && reach(p.match) === top)) ? 'page' : undefined}>{p.label}<svg className="chev" aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3.5l3 3 3-3" /></svg></Link>
            {menu === p.label ? (
              <ul className="menu">
                {MENUS[p.label].map(([label, href]) => (
                  <li key={label}>{href
                    ? <Link href={href} prefetch={false} aria-current={path === href ? 'page' : undefined} onClick={() => setMenu(null)}>{label}</Link>
                    : <button type="button" onClick={() => { setMenu(null); setOpen(true) }}>{label}</button>}</li>
                ))}
              </ul>
            ) : null}
            </div>
          ))}
        </nav>
        {signedIn === false && !path.startsWith('/login') && !path.startsWith('/signup')
          ? <Link href={`/login?redirectTo=${encodeURIComponent(path)}`} className="signin" aria-label="Sign in"><span>Sign in</span><PersonIcon /></Link>
          : null}
        {signedIn ? (
          <Link href="/account" className="find" aria-label="Your account" aria-current={path.startsWith('/account') ? 'page' : undefined}>
            <PersonIcon />
          </Link>
        ) : null}
        <button className="find" aria-label={open ? 'Close search' : 'Find a person'} aria-expanded={open} onClick={() => { setMenu(null); setOpen(!open) }}>
          {open
            ? <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            : <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>}
        </button>
      </div>
      {open ? (
        <div className="search">
          <form className="box" role="search" action="/search" onSubmit={e => { if (hits?.length) { e.preventDefault(); window.location.href = hitHref(hits[0]) } }}>
            <label htmlFor="rdp-q" className="sr-only">Search {LIBRARY_SIZE} birth charts by name</label>
            <input id="rdp-q" ref={input} name="q" type="search" autoComplete="off" placeholder={`Search ${LIBRARY_SIZE} birth charts`} value={q} onChange={e => setQ(e.target.value)} />
            {hits && hits.length ? (
              <div className="results">
                {hits.map(h => (
                  <Link key={hitHref(h)} href={hitHref(h)} prefetch={h.href ? false : undefined}>
                    <span>{h.name}</span>
                    {h.born ? <small>born {Number(h.born.slice(0, 4))}</small> : null}
                    {h.sun_sign ? <small><span style={{ display: 'inline-flex', verticalAlign: '-3px', marginRight: 4 }}><Icon name="sun" size={16} /></span>{h.sun_sign}</small> : null}
                  </Link>
                ))}
              </div>
            ) : null}
            {/* The license asks for a link to each person's own record, not one for the list. */}
            {hits?.some(h => h.href && h.adb) ? <p className="hint">Birth data from Astro-Databank: {hits.filter(h => h.href && h.adb).map((h, i) => <span key={h.slug}>{i ? ', ' : ''}<a className="tlink" href={h.adb!} target="_blank" rel="noopener">{h.name}</a></span>)}</p> : null}
            {hits && !hits.length && !fb ? <AskToAdd key={q.trim()} name={q.trim()} /> : null}
            {hits && !hits.length ? (
              <p className="hint">
                {fb ? <Link className="tlink" href={fb.href}>{fb.text}</Link> : <>No one by that name in the library yet.</>}
              </p>
            ) : null}
          </form>
        </div>
      ) : null}
    </header>
  )
}
