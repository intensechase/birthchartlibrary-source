import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { formatBirthDate } from '@/lib/format-birth'
import { HOME_BIRTHDAY, safeSessionSet } from '@/lib/safe-storage'
import { track } from '@/lib/track'
import type { HomeCotd, HomePerson } from '@/lib/redesign/home-view'
import { DISC, ELEMENT_OF, signIcon } from '@/lib/redesign/astro'
import SkyDiagram from './SkyDiagram'
import AdSlot from './AdSlot'
import { AdbCredit } from '@/components/AdbCredit'
import { hitHref, type SearchHit } from '@/lib/search-hit'
import AskToAdd from './AskToAdd'

// The home page, and a few pieces other pages share (Face, SignChip, PersonCard, Search).
const ROLE_DISC: Record<string, [string, string]> = { Sun: [DISC.SUN, 'sun'], Moon: [DISC.MOON, 'moon'], Rising: [DISC.RISING, 'ascendant'] }
const initials = (n: string) => n.split(' ').filter(w => /^[A-Z]/.test(w)).map(w => w[0]).slice(0, 2).join('')
export const ELC: Record<string, string> = { Fire: '#FF8A65', Earth: '#8FCB8F', Air: '#F2D16B', Water: '#5FA8F0' }

// A face: the photo when it loads, initials on the sign's element colour otherwise.
export function Face({ name, slug, sign, size, src = slug && `/api/img/${slug}` }: { name: string; slug?: string; sign?: string; size: number; src?: string }) {
  const [ok, setOk] = useState(true)
  // A photo that fails before hydration never fires onError; catch it on mount.
  const img = useRef<HTMLImageElement>(null)
  useEffect(() => { const el = img.current; if (el && el.complete && el.naturalWidth === 0) setOk(false) }, [])
  return (
    <span className="face" style={{ width: size, height: size, background: ELC[ELEMENT_OF[sign ?? ''] ?? 'Air'] ?? '#C3CBFF', fontSize: Math.round(size * 0.36) }}>
      {name === 'You' ? 'You' : initials(name)}
      {ok && src ? <img ref={img} src={src} alt="" width={size} height={size} loading="lazy" onError={() => setOk(false)} /> : null}
    </span>
  )
}

// One person in a search list. A chart without a written profile shows the birth date and place, which also tells two people with
// the same name apart, and the credit link our license asks for.
export function HitRow({ hit: h, size }: { hit: SearchHit; size: number }) {
  const signs = h.sun_sign ? `${h.sun_sign} Sun${h.moon_sign ? `, ${h.moon_sign} Moon` : ''}` : null
  return (
    <div className="mwrap">
      <Link prefetch={false} href={hitHref(h)}>
        <Face name={h.name} slug={h.href ? undefined : h.slug} sign={h.sun_sign ?? undefined} size={size} />
        <span><b>{h.name}</b>{h.born ? <small>{[formatBirthDate(h.born), h.place].filter(Boolean).join(' · ')}</small> : signs ? <small>{signs}</small> : null}</span>
      </Link>
      {h.adb ? <AdbCredit url={h.adb} name={h.name} /> : null}
    </div>
  )
}

export function SignChip({ sign, role }: { sign: string; role?: string }) {
  return <span className="schip"><span className={`el-${ELEMENT_OF[sign]}`}><Icon name={signIcon(sign)} size={14} /></span>{sign}{role ? ` ${role}` : ''}</span>
}

interface Birthday { sun: string; suns: string[]; moon: string; moons: string[] }

export function Search() {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[] | null>(null)
  useEffect(() => {
    if (q.trim().length < 2) { setHits(null); return }
    const ctl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/search/celebrities?q=${encodeURIComponent(q.trim())}&library=1`, { signal: ctl.signal })
        .then(r => (r.ok ? r.json() : null)).then(rows => setHits(Array.isArray(rows) ? rows : null)).catch(() => {})
    }, 200)
    return () => { clearTimeout(t); ctl.abort() }
  }, [q])
  return (
    <form className="hsearch" role="search" action="/search" onSubmit={e => { if (hits?.length) { e.preventDefault(); window.location.href = hitHref(hits[0]) } }}>
      <label htmlFor="home-q" className="sr-only">Find anyone’s chart</label>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <input id="home-q" name="q" type="search" autoComplete="off" placeholder="Find anyone’s chart" value={q} onChange={e => setQ(e.target.value)} />
      {hits && hits.length ? (
        <div className="hits">
          {hits.map(h => <HitRow key={hitHref(h)} hit={h} size={40} />)}
        </div>
      ) : null}
      {hits && !hits.length ? <div className="none"><p>No one by that name in the library yet.</p><AskToAdd key={q.trim()} name={q.trim()} /></div> : null}
    </form>
  )
}

// The page's one main job (owner 1/2/2027): a birthday gives the Sun and Moon signs on the spot, then the chart form opens with it
// filled in (MineForm reads HOME_BIRTHDAY from this tab). The date goes to /api/twins, which stores nothing, and never into a page address.
function YourBirthday({ moonLines }: { moonLines: Record<string, string> }) {
  const [date, setDate] = useState('')
  const [t, setT] = useState<Birthday | null | 'err'>(null)
  const [busy, setBusy] = useState(false)
  const go = async (e: FormEvent) => {
    e.preventDefault()
    if (!date || busy) return
    setBusy(true)
    const got: Birthday | null = await fetch(`/api/twins?date=${encodeURIComponent(date)}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
    setBusy(false)
    setT(got ?? 'err')
    if (got) { safeSessionSet(HOME_BIRTHDAY, date); track('home_birthday') }
  }
  const moved = t && t !== 'err' ? [t.suns.length > 1 && 'Sun', t.moons.length > 1 && 'Moon'].filter(Boolean).join(' and ') : ''
  return (
    <div className="bday" data-birth>
      <form onSubmit={go}>
        <label htmlFor="home-date" className="sr-only">Your birthday</label>
        <div className="datein">
          <input id="home-date" type="date" value={date} onChange={e => { setDate(e.target.value); setT(null) }} required />
          <button className="btn" type="submit" disabled={busy}>See my signs</button>
        </div>
      </form>
      <div aria-live="polite">
        {t === 'err' ? <p className="bdayerr">That didn’t work. Check the date and try again.</p> : null}
        {t && t !== 'err' ? (
          <div className="bdayres">
            <div className="signs2">
              {([['Sun', t.suns, 'who you’re aiming to be'], ['Moon', t.moons, 'what you need']] as const).map(([role, signs, means]) => (
                <div key={role}>
                  <span className="disc" style={{ width: 36, height: 36, background: ROLE_DISC[role][0] }}><Icon name={ROLE_DISC[role][1] as never} size={20} /></span>
                  <span><b>{signs.join(' or ')}</b><small>{role}: {means}</small></span>
                </div>
              ))}
            </div>
            {t.moons.length === 1 && moonLines[t.moon] ? <p>{moonLines[t.moon]}</p> : null}
            <p className="next">{moved ? `Your ${moved} changed signs around that day. Your birth time and place settle it, and give you your rising sign too.` : 'Add your birth time and place for your rising sign and the rest of your chart.'}</p>
            <Link className="btn" href="/birth-chart?new=1&ref=home-birthday">See my whole chart</Link>
            <small className="free">Free, and no account needed.</small>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function PersonCard({ p }: { p: HomePerson }) {
  const card = (
    <Link className="wkcard" prefetch={false} href={`/celebrity-birth-charts/${p.slug}`}>
      <Face name={p.name} slug={p.photo === false ? undefined : p.slug} sign={p.sun} size={52} />
      <span><b>{p.name}</b><small>{p.date}</small></span>
      <span className="signs">{p.sun ? <SignChip sign={p.sun} role="Sun" /> : null}{p.moon ? <SignChip sign={p.moon} role="Moon" /> : null}{p.rising ? <SignChip sign={p.rising} role="rising" /> : null}</span>
    </Link>
  )
  return <div className="wkwrap">{card}{p.adb ? <AdbCredit url={p.adb} name={p.name} /> : null}</div>
}

// Signed-in readers: their own chart at the top of the home page (game plan 2b, 12/8). Filled in after
// load from /api/my-chart (private, never cached), so the cached page stays the same for everyone.
function YourChart() {
  const [c, setC] = useState<{ id: string; sun: string | null; moon: string | null; rising: string | null } | null>(null)
  useEffect(() => {
    let live = true
    fetch('/api/my-chart', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).then(j => { if (live && j?.id) setC(j) }).catch(() => {})
    return () => { live = false }
  }, [])
  if (!c) return null
  const three = [c.sun && `${c.sun} Sun`, c.moon && `${c.moon} Moon`, c.rising && `${c.rising} rising`].filter(Boolean).join(' · ')
  return (
    <section className="minestrip" aria-label="Your chart">
      <div><small>Your chart</small><b>{three}</b></div>
      <div className="acts">
        <Link className="btn" href={`/birth-chart/${c.id}`}>Open your chart</Link>
        <Link className="btn ghost" href={`/birth-chart/${c.id}#stands-out`}>What stands out</Link>
      </div>
    </section>
  )
}

export interface HomeProps { cotd: HomeCotd | null; charts: string | null; moonLines: Record<string, string>; lessons: number }

// One screen of choices (see yourself, look someone up, learn), one real chart, and the end (owner 1/2/2027, "less is more").
// What used to be here has its own page: /sky, /born-today, /celebrity-birth-charts, /celebrity-match.
export default function HomePage({ cotd: c, charts, moonLines, lessons }: HomeProps) {
  return (
    <div className="wrap wide hm">
      <YourChart />
      <div className="open homeopen">
        <h1>See the sky <span className="keep">you were born under.</span></h1>
        <p className="sub">That’s what a birth chart is. Start yours with your birthday.</p>
        <YourBirthday moonLines={moonLines} />
        <p className="orline">{charts ? `Curious about someone else? We have more than ${charts} charts.` : 'Curious about someone else?'}</p>
        <Search />
        <Link className="way" href="/start">
          <span><b>Learn to read a chart yourself</b><small>{lessons} short lessons, starting from zero</small></span>
          <span className="go" aria-hidden="true">›</span>
        </Link>
      </div>

      {c ? (
        <article className="card cotd" aria-labelledby="cotd-h">
          <div className="ctop">
            <span className="label">Chart of the day: {c.label}</span>
            <span className={c.tier ? 'tier' : 'tier none'}><b>{c.tier ?? '?'}</b>{c.tierText}</span>
          </div>
          <h2 id="cotd-h"><Link prefetch={false} href={`/celebrity-birth-charts/${c.slug}`}>{c.name}</Link></h2>
          <p className="when"><span className="born">{c.when}<br />{c.place}{c.adb ? <br /> : null}</span>{c.adb ? <AdbCredit url={c.adb} name={c.name} /> : null}</p>
          <div className="cotdbody">
            {c.hasTime && c.asc != null ? (
              <div className="sky">
                <SkyDiagram bodies={c.bodies} asc={c.asc} mc={c.mc} slug={c.slug} city={c.city} name={c.name} stellium={false} base={`/celebrity-birth-charts/${c.slug}`} />
              </div>
            ) : null}
            <div className="cotdtext">
              <div className="big3">
                {c.bigThree.map(b => (
                  <Link key={b.role} className="b3" prefetch={false} href={`/celebrity-birth-charts/${c.slug}?card=${b.role === 'Rising' ? 'rising' : b.role.toLowerCase()}`}>
                    <span className="disc" style={{ width: 32, height: 32, background: ROLE_DISC[b.role][0] }}><Icon name={ROLE_DISC[b.role][1] as never} size={18} /></span>
                    <span><b>{b.sign}</b><small>{b.role}</small></span>
                  </Link>
                ))}
              </div>
              {c.lead ? <p className="quote">{c.lead}</p> : null}
              <div><Link className="btn" prefetch={false} href={`/celebrity-birth-charts/${c.slug}`}>Open the chart</Link></div>
            </div>
          </div>
        </article>
      ) : null}

      <AdSlot label="Ad 1: after the chart of the day" />
    </div>
  )
}
