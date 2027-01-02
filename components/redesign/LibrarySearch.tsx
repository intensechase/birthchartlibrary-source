import { useEffect, useState } from 'react'
import Link from 'next/link'
import { hitHref, type SearchHit } from '@/lib/search-hit'
import { HitRow, Search } from './HomePage'

// The library's own search: by name, or by birthday (owner 12/30).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
type Found = { people: SearchHit[]; more: boolean }

function Birthday() {
  const [month, setMonth] = useState(0)
  const [day, setDay] = useState(0)
  const [year, setYear] = useState('')
  const [found, setFound] = useState<Found | 'err' | null>(null)
  const ready = month > 0 && day > 0 && (year === '' || /^\d{4}$/.test(year))
  useEffect(() => {
    if (!ready) { setFound(null); return }
    const ctl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/search/birthday?month=${month}&day=${day}${year ? `&year=${year}` : ''}`, { signal: ctl.signal })
        .then(r => (r.ok ? r.json() : 'err')).then(setFound).catch(() => { if (!ctl.signal.aborted) setFound('err') })
    }, 200)
    return () => { clearTimeout(t); ctl.abort() }
  }, [ready, month, day, year])
  const date = `${MONTHS[month - 1]} ${day}${year ? `, ${year}` : ''}`
  return (
    <div className="hsearch bday">
      <div className="bdayin">
        <select data-birth aria-label="Month" value={month} onChange={e => { const m = Number(e.target.value); setMonth(m); if (m && day > DAYS[m - 1]) setDay(0) }}>
          <option value={0}>Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <select data-birth aria-label="Day" value={day} onChange={e => setDay(Number(e.target.value))}>
          <option value={0}>Day</option>{Array.from({ length: DAYS[month - 1] ?? 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
        <input data-birth aria-label="Year (optional)" placeholder="Any year" inputMode="numeric" maxLength={4} value={year} onChange={e => setYear(e.target.value.replace(/\D/g, ''))} />
      </div>
      <div aria-live="polite">
        {found === 'err' ? <p className="none">That didn’t work. Please try again in a minute.</p> : null}
        {found && found !== 'err' ? (found.people.length ? (
          <>
            <div className="hits">{found.people.map(h => <HitRow key={hitHref(h)} hit={h} size={40} />)}</div>
            {found.more ? <p className="none"><Link href={`/born-on/${MONTHS[month - 1].toLowerCase()}-${day}`}>See more people born on {MONTHS[month - 1]} {day}</Link>{year ? '' : ', or add a year to narrow it down'}</p> : null}
          </>
        ) : <p className="none">No one born on {date} in the library yet.</p>) : null}
      </div>
    </div>
  )
}

export default function LibrarySearch() {
  const [by, setBy] = useState<'name' | 'birthday'>('name')
  return (
    <div className="libsearch">
      <div className="seg" role="radiogroup" aria-label="Search by">
        <button type="button" role="radio" aria-checked={by === 'name'} onClick={() => setBy('name')}>By name</button>
        <button type="button" role="radio" aria-checked={by === 'birthday'} onClick={() => setBy('birthday')}>By birthday</button>
      </div>
      {by === 'name' ? <Search /> : <Birthday />}
    </div>
  )
}
