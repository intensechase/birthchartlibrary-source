import { useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import type { HomePerson } from '@/lib/redesign/home-view'
import { hitHref, type SearchHit } from '@/lib/search-hit'
import { Face, PersonCard } from './HomePage'
import { AdbCredit } from '@/components/AdbCredit'
import { readKept } from '@/lib/kept-chart'
import { track } from '@/lib/track'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import AdSlot from './AdSlot'

// Born today (stage 'library'): today's birthdays as person cards; when a day
// has few, the rest of the week fills in so the page is never one lonely card.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function Lookup() {
  const router = useRouter()
  const [m, setM] = useState(0) // 1 to 12; 0 = not picked
  const [d, setD] = useState(0)
  const go = (e: React.FormEvent) => {
    e.preventDefault()
    if (m && d && d <= DAYS[m - 1]) router.push(`/born-on/${MONTHS[m - 1].toLowerCase()}-${d}`)
  }
  return (
    <form className="card lookup" onSubmit={go}>
      <h2 id="look-h">Look up any birthday</h2>
      <div className="datein">
        <label className="sr-only" htmlFor="lk-m">Month</label>
        <select id="lk-m" value={m} onChange={e => { setM(Number(e.target.value)); setD(0) }}>
          <option value={0}>Month</option>
          {MONTHS.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
        </select>
        <label className="sr-only" htmlFor="lk-d">Day</label>
        <select id="lk-d" value={d} onChange={e => setD(Number(e.target.value))} disabled={!m}>
          <option value={0}>Day</option>
          {Array.from({ length: m ? DAYS[m - 1] : 31 }, (_, i) => i + 1).map(x => <option key={x} value={x}>{x}</option>)}
        </select>
        <button className="btn" type="submit" disabled={!m || !d}>Show charts</button>
      </div>
    </form>
  )
}

// Everyone else born that day: best known first, ten at a time, by decade or by the reader's own Moon sign. Loaded only when asked
// for, and never the whole day at once. People with a written profile are in the grid above, and join their decade here.
type Page = { people: SearchHit[]; more: boolean; decades: string[] }
type Pick = { decade?: string; moon?: string }
const yearOf = (p: HomePerson) => p.date.split(', ').pop() ?? ''
const decadeOf = (year: string) => (Number(year) < 1900 ? 'old' : `${year.slice(0, 3)}0`)
const decadeName = (d: string) => (d === 'old' ? 'Before 1900' : `${d}s`)

/** The reader's Moon sign: from their account, else from the chart kept in this browser. Null = no chart yet; 'unsure' = a chart
 *  without a birth time, when the Moon may have changed sign that day. */
async function myMoon(): Promise<string | null> {
  const mine = await fetch('/api/my-chart', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null)).catch(() => null)
  if (mine?.id && !mine.timed) return 'unsure'
  const sign = mine?.moon ?? readKept()?.chart.view.bigThree.find(b => b.card === 'moon')?.sign
  return !sign ? null : SIGN_NAMES.includes(sign as never) ? sign : 'unsure' // it can read "Aries or Taurus"
}

function Row({ name, href, slug, sign, born, place, moon, rating, adb }: { name: string; href: string; slug?: string; sign?: string; born: string; place?: string; moon?: string | null; rating?: string; adb?: string | null }) {
  return (
    <div className="mwrap">
      <Link prefetch={false} href={href}>
        <Face name={name} slug={slug} sign={sign} size={40} />
        <span><b>{name}</b><small>{['Born ' + born, place].filter(Boolean).join(' · ')}</small>{moon || rating ? <small>{[moon && `Moon in ${moon}`, rating && `Birth time rated ${rating}`].filter(Boolean).join(' · ')}</small> : null}</span>
      </Link>
      {adb ? <AdbCredit url={adb} name={name} /> : null}
    </div>
  )
}

function MoreCharts({ dateLabel, profiles, count }: { dateLabel: string; profiles: HomePerson[]; count: number | null }) {
  const [page, setPage] = useState<Page | null>(null)
  const [pick, setPick] = useState<Pick>({})
  const [moon, setMoon] = useState<string | null | undefined>(undefined) // undefined until we have looked
  const [state, setState] = useState<'busy' | 'err' | null>(null)
  const asked = useRef(0) // a slow answer to an earlier tap is dropped
  const [month, day] = dateLabel.split(' ')
  const load = (to: Pick, skip = 0) => {
    const n = ++asked.current
    setState('busy')
    if (!page) track('birthday_list', 'open')
    else if (skip) track('birthday_list', 'more')
    else if (to.moon) track('birthday_list', 'moon')
    else if (to.decade) track('birthday_list', 'decade')
    if (moon === undefined) myMoon().then(setMoon)
    fetch(`/api/search/birthday?${new URLSearchParams({ month: String(MONTHS.indexOf(month) + 1), day, only: 'charts', skip: String(skip), ...to })}`)
      .then(r => (r.ok ? r.json() as Promise<Page> : Promise.reject(r.status)))
      .then(got => { if (n === asked.current) { setPick(to); setPage(was => (skip && was ? { ...got, people: [...was.people, ...got.people] } : got)); setState(null) } })
      .catch(() => { if (n === asked.current) setState('err') })
  }
  if (count === 0) return null
  const all = !pick.decade && !pick.moon
  const above = all ? [] : profiles.filter(p => (pick.moon ? p.moon === pick.moon : decadeOf(yearOf(p)) === pick.decade))
  const decades = page ? [...new Set([...page.decades, ...profiles.map(p => decadeOf(yearOf(p)))])].sort((a, b) => (a === 'old' ? 1 : b === 'old' ? -1 : Number(b) - Number(a))) : []
  return (
    <section className="band morebday" aria-label={`More people born on ${dateLabel}`}>
      {page ? <h2>More people born on {dateLabel}</h2>
        : <button type="button" className="btn" disabled={state === 'busy'} onClick={() => load({})}>{state === 'busy' ? 'Loading…' : count ? `See ${count} more ${count === 1 ? 'person' : 'people'} born on ${dateLabel}` : `More people born on ${dateLabel}`}</button>}
      {page ? (
        <div className="fchips" role="group" aria-label="Show">
          <button type="button" aria-pressed={all} onClick={() => load({})}>All</button>
          {moon && moon !== 'unsure' ? <button type="button" aria-pressed={!!pick.moon} onClick={() => load({ moon })}>Same Moon as you</button> : null}
          {decades.map(d => <button key={d} type="button" aria-pressed={pick.decade === d} onClick={() => load({ decade: d })}>{decadeName(d)}</button>)}
        </div>
      ) : null}
      {page && pick.moon ? <p className="note">Your Moon is in {pick.moon}. So was theirs.</p> : null}
      {page && all && moon === null ? <p className="note">They nearly all share a Sun sign, but not a Moon sign. <Link href="/birth-chart">Find your Moon sign</Link> to see who has the same one.</p> : null}
      <div className="hsearch" aria-live="polite" aria-busy={state === 'busy'}>
        {page ? (above.length + page.people.length ? (
          <div className="hits bdaygrid">
            {above.map(p => <Row key={p.slug} name={p.name} href={`/celebrity-birth-charts/${p.slug}`} slug={p.photo === false ? undefined : p.slug} sign={p.sun} born={yearOf(p)} moon={p.moon} adb={p.adb} />)}
            {page.people.map(h => <Row key={hitHref(h)} name={h.name} href={hitHref(h)} sign={profiles[0]?.sun} born={(h.born ?? '').slice(0, 4)} place={h.place} moon={h.moon_sign} rating={h.rating} adb={h.adb} />)}
          </div>
        ) : <p className="none">{pick.moon ? `No one here born on ${dateLabel} has the Moon in ${pick.moon}.` : `No other charts for ${dateLabel} right now.`}</p>) : null}
        {state === 'err' ? <p className="none">That didn’t work. Please try again in a minute.</p> : null}
      </div>
      {page?.more ? <button type="button" className="ask" disabled={state === 'busy'} onClick={() => load(pick, page.people.length)}>Show 10 more</button> : null}
    </section>
  )
}

const names = (ps: HomePerson[]) => ps.map(p => p.name).join(', ').replace(/, ([^,]*)$/, ' and $1')

// `when` is 'today' on /born-today and 'on March 21' on /born-on/<date>.
function intro(today: HomePerson[], thin: boolean, when: string): string {
  const week = thin ? ' Here is everyone else born within three days of it, too.' : ''
  if (today.length === 0) return `No one in the library has a birthday ${when}.${thin ? ' Here is everyone born within three days of it.' : ''}`
  if (today.length < 4) return `${names(today)} ${today.length === 1 ? 'has a birthday' : 'have birthdays'} ${when}.${week}`
  return `${today.length} charts in the library have a birthday ${when}.`
}

export default function BornTodayPage({ dateLabel, people, moreCount, when = 'today', children }: { dateLabel: string; people: HomePerson[]; moreCount: number | null; when?: string; children?: ReactNode }) {
  const today = people.filter(p => p.offset === 0)
  const rest = people.filter(p => p.offset !== 0)
  const thin = today.length < 4 && rest.length > 0
  return (
    <div className="wrap wide hm lib">
      <div className="open">
        <h1>Born on {dateLabel}</h1>
        <p className="sub">{intro(today, thin, when)}</p>
        {children}
      </div>
      {/* A thin day reads better as one grid, today's birthdays first, than as a
          lone card above a second list. */}
      {thin || today.length ? <div className="pgrid">{(thin ? [...today, ...rest] : today).map(p => <PersonCard key={p.slug} p={p} />)}</div> : null}

      {/* Keyed by date: /born-on pages share this component, so a new day starts closed. */}
      <MoreCharts key={dateLabel} dateLabel={dateLabel} profiles={today} count={moreCount} />

      <AdSlot label="Ad 1: after the birthdays" />

      <section className="band" aria-labelledby="look-h"><Lookup /></section>
      <p className="lede more-link"><Link className="more" href="/celebrity-birth-charts">Browse the whole library</Link></p>
    </div>
  )
}
