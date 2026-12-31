import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import type { HomePerson } from '@/lib/redesign/home-view'
import { hitHref, type SearchHit } from '@/lib/search-hit'
import { HitRow, PersonCard } from './HomePage'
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

// Charts without a written profile, a few at a time and only when asked for (never the whole day).
function MoreCharts({ dateLabel }: { dateLabel: string }) {
  const [state, setState] = useState<{ people: SearchHit[]; more: boolean } | 'busy' | 'err' | null>(null)
  const [month, day] = dateLabel.split(' ')
  const load = () => {
    setState('busy')
    fetch(`/api/search/birthday?month=${MONTHS.indexOf(month) + 1}&day=${day}&only=charts`)
      .then(r => (r.ok ? r.json() : 'err')).then(setState).catch(() => setState('err'))
  }
  const found = state && state !== 'busy' && state !== 'err' ? state : null
  return (
    <section className="band libsearch" aria-label={`More people born on ${dateLabel}`}>
      {found ? null : <button type="button" className="btn" disabled={state === 'busy'} onClick={load}>{state === 'busy' ? 'Loading…' : `More people born on ${dateLabel}`}</button>}
      <div className="hsearch" aria-live="polite">
        {state === 'err' ? <p className="none">That didn’t work. Please try again in a minute.</p> : null}
        {found ? (found.people.length ? (
          <>
            <h2>More people born on {dateLabel}</h2>
            <div className="hits">{found.people.map(h => <HitRow key={hitHref(h)} hit={h} size={40} />)}</div>
            {found.more ? <p className="none">There are others. <Link href="/celebrity-birth-charts">Search the library by birthday</Link> and add a year to find them.</p> : null}
          </>
        ) : <p className="none">No other charts for {dateLabel} right now.</p>) : null}
      </div>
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

export default function BornTodayPage({ dateLabel, people, when = 'today', children }: { dateLabel: string; people: HomePerson[]; when?: string; children?: ReactNode }) {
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
      <MoreCharts key={dateLabel} dateLabel={dateLabel} />

      <AdSlot label="Ad 1: after the birthdays" />

      <section className="band" aria-labelledby="look-h"><Lookup /></section>
      <p className="lede more-link"><Link className="more" href="/celebrity-birth-charts">Browse the whole library</Link></p>
    </div>
  )
}
