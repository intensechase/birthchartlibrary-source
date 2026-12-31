import { useEffect, useRef, useState, type FormEvent } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { getUser } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { SIGN_LIST } from '@/lib/constants'
import { isSignedIn, readKept } from '@/lib/kept-chart'
import { safeSessionGet, safeSessionSet } from '@/lib/safe-storage'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import { Face, SignChip } from '@/components/redesign/HomePage'
import { AdbCredit } from '@/components/AdbCredit'
import ShareTwins from '@/components/redesign/ShareTwins'
import type { MatchPerson } from '@/lib/match-list'
import { LIBRARY_PATH, libraryPhotoSrc } from '@/lib/search-hit'
import { track } from '@/lib/track'

interface Signs { sun: string; moon: string; rising: string; venus?: string; mars?: string; mercury?: string }
interface Match { name: string; slug: string; sun: string; moon: string; rising: string | null; big: number; shares: string[]; adb?: string | null }
interface Found { results: Match[]; people: MatchPerson[]; more: boolean; total: number | null; checked?: number | null }
interface Props { own: Signs | null }

const KEY = 'bcl-f:match'
const LIST_KEY = 'bcl-f:match-list' // what was loaded, so the back button returns to the same person
const isSign = (v: unknown): v is string => typeof v === 'string' && SIGN_LIST.includes(v)
const list = (a: string[]) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')}, and ${a[a.length - 1]}`)
const GROUPS: [big: number, title: string][] = [[3, 'All three'], [2, 'Two of three'], [1, 'One of three']]

export const getServerSideProps: GetServerSideProps<Props> = async context => {
  const user = await getUser(context)
  if (!user) return { props: { own: null } }
  const row = await queryOne<{ timed: boolean; chart_data: { planets?: { planet: string; sign: string }[]; ascendantSign?: string } }>(
    'SELECT (birth_time_enc IS NOT NULL) AS timed, chart_data FROM birth_charts WHERE user_id = $1 AND is_primary = true',
    [user.id],
  )
  const sign = (id: string) => row?.chart_data?.planets?.find(p => p.planet === id)?.sign ?? ''
  if (!sign('SUN') || !sign('MOON')) return { props: { own: null } }
  return {
    props: {
      own: {
        sun: sign('SUN'), moon: sign('MOON'), rising: row?.timed ? row.chart_data.ascendantSign ?? '' : '',
        venus: sign('VENUS'), mars: sign('MARS'), mercury: sign('MERCURY'),
      },
    },
  }
}

export default function CelebrityMatchPage({ own }: Props) {
  const [mode, setMode] = useState<'date' | 'signs'>('signs')
  const [date, setDate] = useState('')
  const [pick, setPick] = useState<Signs>({ sun: '', moon: '', rising: '' })
  const [shown, setShown] = useState<Signs | null>(null)
  const [other, setOther] = useState<{ sun?: string; moon?: string }>({})
  const [mine, setMine] = useState<Signs | null>(own)
  const [found, setFound] = useState<Found | null>(null)
  const [moreBusy, setMoreBusy] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)
  const listRef = useRef<HTMLElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = useRef(0)
  const isMineRef = useRef(false)

  async function ask(s: Signs, skip: number): Promise<Found> {
    const r = await fetch('/api/celebrity-match', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...s, skip }) })
    if (!r.ok) throw new Error(r.status === 429 ? 'Too many searches. Try again in a minute.' : '')
    return r.json()
  }

  async function showMore() {
    if (!shown || !found) return
    const n = run.current
    setMoreBusy(true); setMoreError(null); track('match_list', 'more')
    try {
      const d = await ask(shown, found.people.length)
      if (n === run.current) setFound(was => (was ? { ...was, people: [...was.people, ...d.people], more: d.more } : was))
    } catch (e) {
      if (n === run.current) setMoreError((e as Error).message || 'That did not work. Try again in a moment.')
    } finally {
      if (n === run.current) setMoreBusy(false)
    }
  }

  // Remember the list and the person before leaving, and mark the address so the back button knows to use it.
  const leaving = (slug: string) => {
    if (!shown || !found) return
    safeSessionSet(LIST_KEY, JSON.stringify({ shown, other, found, at: slug }))
    const url = '/celebrity-match?back=1'
    window.history.replaceState({ ...window.history.state, as: url, url }, '', url)
  }

  async function find(s: Signs, alt: { sun?: string; moon?: string } = {}) {
    const n = ++run.current
    setBusy(true); setError(null); setPick(s); setOther(alt); setMoreBusy(false); setMoreError(null)
    safeSessionSet(KEY, JSON.stringify({ sun: s.sun, moon: s.moon, rising: s.rising }))
    try {
      const d = await ask(s, 0)
      if (n !== run.current) return
      setFound(d); setShown(s)
      // The form moves above a lookup, so start the page from the top.
      if (isMineRef.current) window.scrollTo({ top: 0 })
    } catch (e) {
      if (n === run.current) setError((e as Error).message || 'That did not work. Try again in a moment.')
    } finally {
      if (n === run.current) setBusy(false)
    }
  }

  // The last signs looked up in this tab, else the reader's own chart: from the
  // account, or the one kept on this device.
  useEffect(() => {
    let me = own
    if (!me && !isSignedIn()) {
      const v = readKept()?.chart.view
      const big = (id: string) => v?.bodies.find(b => b.id === id)?.sign ?? ''
      if (v && big('SUN') && big('MOON')) me = { sun: big('SUN'), moon: big('MOON'), rising: v.hasTime ? v.risingSign ?? '' : '', venus: big('VENUS'), mars: big('MARS'), mercury: big('MERCURY') }
    }
    setMine(me)
    // Signs in the address (?sun=leo&moon=scorpio&rising=aries), from the site search
    // or a shared link, come first.
    const qs = new URLSearchParams(window.location.search)
    const fromUrl = (k: string) => { const v = (qs.get(k) ?? '').trim().toLowerCase(); return v ? v[0].toUpperCase() + v.slice(1) : '' }
    const u = { sun: fromUrl('sun'), moon: fromUrl('moon'), rising: fromUrl('rising') }
    if (isSign(u.sun) || isSign(u.moon) || isSign(u.rising)) {
      const s = { sun: isSign(u.sun) ? u.sun : '', moon: isSign(u.moon) ? u.moon : '', rising: isSign(u.rising) ? u.rising : '' }
      setMode('signs')
      if (s.sun && s.moon) find(s); else setPick(s)
      return
    }
    if (qs.get('back') === '1') {
      try {
        const kept = JSON.parse(safeSessionGet(LIST_KEY) ?? 'null') as { shown: Signs; other: { sun?: string; moon?: string }; found: Found; at: string } | null
        if (kept && isSign(kept.shown.sun) && isSign(kept.shown.moon) && Array.isArray(kept.found.people)) {
          setShown(kept.shown); setPick(kept.shown); setOther(kept.other); setFound(kept.found)
          requestAnimationFrame(() => requestAnimationFrame(() => listRef.current?.querySelector(`a[href="${LIBRARY_PATH}${CSS.escape(kept.at)}"]`)?.scrollIntoView({ block: 'center' })))
          return
        }
      } catch { /* ignore */ }
    }
    let last: Partial<Signs> | null = null
    try { last = JSON.parse(safeSessionGet(KEY) ?? 'null') } catch { /* ignore */ }
    if (last && isSign(last.sun) && isSign(last.moon)) {
      const s = { sun: last.sun, moon: last.moon, rising: isSign(last.rising) ? last.rising : '' }
      const same = me && me.sun === s.sun && me.moon === s.moon && me.rising === s.rising
      find(same ? me! : s)
      if (!same) setMode('signs')
    } else if (me) find(me)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function byDate(e: FormEvent) {
    e.preventDefault()
    if (!date) return
    setError(null); setBusy(true)
    try {
      const r = await fetch(`/api/twins?date=${encodeURIComponent(date)}`)
      if (!r.ok) throw new Error()
      const t = await r.json() as { sun: string; suns: string[]; moon: string; moons: string[] }
      await find({ sun: t.sun, moon: t.moon, rising: '' }, { sun: t.suns.find(x => x !== t.sun), moon: t.moons.find(x => x !== t.moon) })
    } catch {
      setBusy(false); setError('That date did not work. Check it and try again.')
    }
  }

  const isMine = !!mine && !!shown && mine.sun === shown.sun && mine.moon === shown.moon && mine.rising === shown.rising
  useEffect(() => { isMineRef.current = isMine }, [isMine])
  const select = (key: 'sun' | 'moon' | 'rising', label: string, empty: string) => (
    <label className="field">
      <span>{label}</span>
      <select value={pick[key]} onChange={e => setPick({ sun: pick.sun, moon: pick.moon, rising: pick.rising, [key]: e.target.value })} required={key !== 'rising'}>
        <option value="">{empty}</option>
        {SIGN_LIST.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    </label>
  )

  // The reader's own matches come before the form; a lookup comes under it.
  const form = (
    <div className="mform">
      <div className="seg" role="radiogroup" aria-label="How to look">
        {([['signs', 'I know my signs'], ['date', 'By birth date']] as const).map(([k, label]) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)}>{label}</button>
        ))}
      </div>
      {mode === 'date' ? (
        <form className="fstack" onSubmit={byDate}>
          <label className="field"><span>Birth date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} required /></label>
          <button type="submit" className="btn wide" disabled={busy || !date}>{busy ? 'Looking…' : 'Find my twins'}</button>
        </form>
      ) : (
        <form className="fstack" onSubmit={e => { e.preventDefault(); if (pick.sun && pick.moon) find(mine && mine.sun === pick.sun && mine.moon === pick.moon && mine.rising === pick.rising ? mine : { sun: pick.sun, moon: pick.moon, rising: pick.rising }) }}>
          <div className="three">{select('sun', 'Sun sign', 'Pick one')}{select('moon', 'Moon sign', 'Pick one')}{select('rising', 'Rising sign', 'Not sure')}</div>
          <button type="submit" className="btn wide" disabled={busy || !pick.sun || !pick.moon}>{busy ? 'Looking…' : 'Find my twins'}</button>
        </form>
      )}
      {error ? <p className="err" role="alert">{error}</p> : null}
    </div>
  )
  const { results, people: listed, more, total } = found ?? { results: [], people: [], more: false, total: null }
  const everyone = shown?.rising ? 3 : 2
  // "more than 46,000": down to the thousand, so it is always true.
  const outOf = found?.checked && found.checked > 1000 ? `, out of more than ${(Math.floor((found.checked - 1) / 1000) * 1000).toLocaleString('en-US')}` : ''
  const matches = shown && found ? (
      <section className="lsec boxlist" aria-live="polite" ref={listRef}>
        <h2>{isMine ? 'Your celebrity twins' : 'Celebrity twins'}</h2>
        <p className="chips"><SignChip sign={shown.sun} role="Sun" /><SignChip sign={shown.moon} role="Moon" />{shown.rising ? <SignChip sign={shown.rising} role="rising" /> : null}</p>
        {other.moon ? <p className="disclose">The Moon changed sign around that day, so it could be {other.moon}. <button type="button" className="tlink" onClick={() => find({ ...shown, moon: other.moon! }, { ...other, moon: shown.moon })}>Use {other.moon}</button></p> : null}
        {other.sun ? <p className="disclose">The Sun changed sign around that day, so it could be {other.sun}. <button type="button" className="tlink" onClick={() => find({ ...shown, sun: other.sun! }, { ...other, sun: shown.sun })}>Use {other.sun}</button></p> : null}
        {mine && !isMine ? <p><button type="button" className="tlink" onClick={() => find(mine)}>Back to your own chart</button></p> : null}
        <ShareTwins sun={shown.sun} moon={shown.moon} rising={shown.rising} results={results} />
        {total === null ? null : total > 0
          ? <p><b>{total.toLocaleString('en-US')}</b> {total === 1 ? 'person' : 'people'} in the library {total === 1 ? 'shares' : 'share'} {shown.rising ? 'all three' : 'this Sun and Moon'}{outOf}.{total > 10 ? ' Written profiles come first, then the best known.' : ''}</p>
          : <p>No one in the library shares {shown.rising ? 'all three' : 'this Sun and Moon'} yet.{listed.length ? ' These people come closest.' : ''}</p>}
        {GROUPS.map(([n, title]) => {
          const people = listed.filter(r => r.big === n)
          if (!people.length) return null
          return (
            <div key={n}>
              <h3>{shown.rising ? title : n === everyone ? 'Sun and Moon' : 'Sun or Moon'}</h3>
              <div className="matches">
                {people.map(p => (
                  <div className="mwrap" key={p.slug}><Link prefetch={false} href={LIBRARY_PATH + p.slug} onClick={() => leaving(p.slug)}>
                    {p.profile ? <Face name={p.name} slug={p.slug} sign={p.sun} size={44} /> : <Face name={p.name} src={p.photo && libraryPhotoSrc(p.slug)} sign={p.sun} size={44} />}
                    <span>
                      <b>{p.name}</b>
                      <small className="one">{[p.job, p.born, p.place].filter(Boolean).map((x, i) => (i ? ` · ${x}` : <em key="job">{x}</em>))}</small>
                      <small>Same {list(p.shares)}{p.rating ? <> · <abbr title={`Birth time rated ${p.rating}`}>{p.rating}</abbr></> : null}{p.profile ? ' · Written profile' : null}</small>
                    </span>
                  </Link>{p.adb ? <AdbCredit url={p.adb} name={p.name} /> : null}</div>
                ))}
              </div>
            </div>
          )
        })}
        {more ? <button type="button" className="ask" disabled={moreBusy} onClick={showMore}>{moreBusy ? 'Loading…' : 'Show 10 more'}</button> : null}
        {moreError ? <p className="err" role="alert">{moreError}</p> : null}
        {listed.length ? <p className="note">AA, A, and B rate how sure the birth time is (<Link href="/method">what they mean</Link>). ADB opens the person’s record at Astro-Databank, our source.</p> : null}
      </section>
    ) : null

  return (
    <>
      <Head>
        <title>Which Celebrity Shares Your Sun, Moon and Rising? | Birth Chart Library</title>
        <meta name="description" content="Find your celebrity twins: famous people with your big three, the same Sun, Moon and rising signs. Pick your signs, or enter your birth date. Free, no account." />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/celebrity-match" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
          { name: 'Home', url: 'https://birthchartlibrary.com' },
          { name: 'Celebrity twins', url: 'https://birthchartlibrary.com/celebrity-match' },
        ])) }} />
      </Head>
      <main className="rdp"><div className="lrn twins">
        <LearnHero crumbs={[{ label: 'Library', href: '/celebrity-birth-charts' }, { label: 'Celebrity twins' }]} title="Which celebrity shares your Sun, Moon and rising?">
          <p>{mine ? 'The famous people whose signs match yours.' : 'Pick your big three if you know them. No signs yet? Your birth date gives your Sun and Moon.'}</p>
        </LearnHero>

        {isMine ? matches : null}
        {isMine ? <h2 className="another">Look up someone else</h2> : null}
        {form}
        {isMine ? null : matches}

        {!mine ? (
          <section className="lsec">
            <h2>Get your rising sign too</h2>
            <p>Make your chart with your birth time and place. Your twins then match on your rising sign too, and written profiles on Venus, Mars, and Mercury.</p>
            <p><Link className="btn" href="/birth-chart?ref=match">Make your chart</Link></p>
          </section>
        ) : null}

        <section className="lsec">
          <h2>How matching works</h2>
          <p>We check the written profiles and tens of thousands of library charts with a sourced birth time. People who share your Sun, Moon, and rising sign come first, then people who share two of the three. In each group the written profiles come first, then the best known.</p>
          <p>A rising sign only counts for people whose birth time is known. Venus, Mars, and Mercury count only for people with a written profile. We show up to 50 people for each set of signs.</p>
        </section>

        <NextLinks title="Keep going" links={[
          { href: '/calculators/synastry', title: 'Compare two charts', sub: 'You and anyone, planet by planet' },
          { href: '/love/celebrity-couples', title: 'Famous couples', sub: 'How their charts fit together' },
          { href: '/born-today', title: 'Born today', sub: 'Who shares today’s date' },
          { href: '/celebrity-birth-charts', title: 'The library', sub: 'Every chart' },
        ]} />
      </div></main>
    </>
  )
}
