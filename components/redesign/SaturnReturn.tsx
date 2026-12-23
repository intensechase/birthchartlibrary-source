import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Disc } from './Disc'
import HouseSwitch from './HouseSwitch'
import CityAutocomplete from '@/components/CityAutocomplete'
import { PersonCard } from './HomePage'
import SaturnWheel from './SaturnWheel'
import type { HomePerson } from '@/lib/redesign/home-view'
import { DISC, ELEMENT_OF, GROUP_COLOR, houseDisc, ordinal, signIcon } from '@/lib/redesign/astro'
import { FIRST_BIRTH, ageOn, returnNow, saturnAt, saturnHouses, saturnReturns, type SaturnAnswer, type SaturnHouses, type SaturnReturn } from '@/lib/saturn-return'
import { isSignedIn, readKept } from '@/lib/kept-chart'
import { calendarFile, googleCalendarUrl, type DayEvent } from '@/lib/calendar'
import { track } from '@/lib/track'
import { errorFrom, OFFLINE_MESSAGE } from '@/lib/plain-error'

// The Saturn return calculator: the form and its answer, shared by /calculators/saturn-return and the widget
// (/embed/saturn-return). Everything is worked out in the browser; the birth date is never sent or put in the address.
const DAY = 86400000
const ORD = ['', 'first', 'second', 'third']
const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }); return (ms: number) => f.format(new Date(ms)) }
export const fullDate = fmt({ month: 'long', day: 'numeric', year: 'numeric' })
export const monthYear = fmt({ month: 'long', year: 'numeric' })
export const shortMonth = fmt({ month: 'short', year: 'numeric' })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function exactSpan(r: SaturnReturn): string {
  const a = monthYear(r.passes[0].at), b = monthYear(r.passes[r.passes.length - 1].at)
  return a === b ? a : `${a} to ${b}`
}

// Saturn's path past the birth position: why some people get one date and others get three.
function PathChart({ a, r, now }: { a: SaturnAnswer; r: SaturnReturn; now: number }) {
  const W = 360, H = 232, L = 10, R = 350, T = 28, B = 196
  const from = r.passes[0].at - 400 * DAY, to = r.passes[r.passes.length - 1].at + 400 * DAY
  const zero = a.position + 360 * r.n
  const pts: [number, number][] = []
  for (let t = from; t <= to; t += 6 * DAY) pts.push([t, saturnAt(t) - zero])
  const reach = Math.max(...pts.map(p => Math.abs(p[1]))) * 1.04
  const x = (t: number) => L + ((t - from) / (to - from)) * (R - L)
  const y = (d: number) => (T + B) / 2 - (d / reach) * ((B - T) / 2)
  const n = (v: number) => Math.round(v * 10) / 10
  const years: number[] = []
  for (let yr = new Date(from).getUTCFullYear() + 1; Date.UTC(yr, 0, 1) < to; yr++) years.push(yr)
  const showNow = now > from && now < to
  // The tinted band is the whole sign, so the wider stretch and the exact dates can be seen together.
  const into = a.position % 30, bandTop = Math.max(T, y(30 - into)), bandBottom = Math.min(B, y(-into))
  return (
    <figure className="srp">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Saturn's path around your ${ORD[r.n]} return. It crosses your birth position ${r.passes.length === 1 ? 'once' : 'three times'}: ${r.passes.map(p => fullDate(p.at)).join(', ')}.`}>
        <rect x={L} width={R - L} y={n(bandTop)} height={n(bandBottom - bandTop)} className="srp-band" />
        {years.map(yr => { const at = x(Date.UTC(yr, 0, 1)); return <g key={yr}><line x1={n(at)} x2={n(at)} y1={T} y2={B} className="srp-grid" />{at > 24 && at < W - 24 ? <text x={n(at)} y={B + 18} textAnchor="middle" className="srp-t">{yr}</text> : null}</g> })}
        <line x1={L} x2={R} y1={n(y(0))} y2={n(y(0))} className="srp-home" />
        {showNow ? <><line x1={n(x(now))} x2={n(x(now))} y1={T - 6} y2={B} className="srp-now" /><text x={n(Math.min(Math.max(x(now), 24), W - 24))} y={T - 12} textAnchor="middle" className="srp-t strong">Today</text></> : null}
        <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${n(x(p[0]))} ${n(y(p[1]))}`).join('')} className="srp-line" />
        {r.passes.map((p, i) => <g key={p.at}><circle cx={n(x(p.at))} cy={n(y(0))} r={9} className="srp-dot" /><text x={n(x(p.at))} y={n(y(0)) + 4} textAnchor="middle" className="srp-n">{i + 1}</text></g>)}
        <text x={L} y={n(y(0)) - 8} className="srp-t strong">Your Saturn</text>
      </svg>
      <figcaption>The colored band is {a.sign}. {r.passes.length === 1
        ? 'The curve is Saturn, and the dashed line is where it was when you were born. This time it crosses once and keeps going.'
        : 'The curve is Saturn, and the dashed line is where it was when you were born. It crosses the line, backs up over it, then crosses for good. Seen from Earth, Saturn moves backward for about four and a half months a year.'}</figcaption>
    </figure>
  )
}

function headline(a: SaturnAnswer, now: number): { title: string; text: string } {
  const { r, state } = returnNow(a, now)
  const nth = ORD[r.n], first = r.passes[0].at, last = r.passes[r.passes.length - 1].at
  const next = r.passes.find(p => p.at > now)
  const age = r.age
  if (state === 'before') return { title: `Your ${nth} Saturn return: ${exactSpan(r)}`, text: `You'll be ${age}. Saturn gets back to ${a.sign} in ${monthYear(r.signFrom)}, and many people count from there.` }
  if (state === 'sign') return { title: `Your ${nth} Saturn return has begun`, text: `Saturn is already back in ${a.sign}. On ${fullDate(first)}, it reaches the exact spot it was in when you were born.` }
  if (state === 'exact') return { title: `You're in your ${nth} Saturn return`, text: next ? `Saturn has already crossed your exact spot. It crosses again on ${fullDate(next.at)}${next.at === last ? ', for the last time' : ''}.` : `Saturn is right on your exact spot.` }
  if (state === 'after') return { title: `Your ${nth} Saturn return is winding down`, text: `The exact part ended on ${fullDate(last)}. Saturn leaves ${a.sign} for good in ${monthYear(r.signTo)}.` }
  return { title: `Your third Saturn return: ${exactSpan(r)}`, text: `You were ${age}. That's three full trips around for Saturn.` }
}

// The reader's own chart, when we already have it: saved in their account, or made here as a guest. It fills in the date
// and gives Saturn's house. `id` is only there for a saved chart.
export interface OwnSaturn { born: string; houses: SaturnHouses | null; id?: string }

export function useOwnSaturn(): OwnSaturn | null {
  const [own, setOwn] = useState<OwnSaturn | null>(null)
  useEffect(() => {
    if (!isSignedIn()) {
      const k = readKept()
      if (!k?.isForSelf) return
      const v = k.chart.view, s = v.bodies.find(b => b.id === 'SATURN')
      setOwn({ born: k.form.birthDate, houses: v.hasTime ? saturnHouses(s?.lon, v.asc, s?.house) : null })
      return
    }
    let live = true
    fetch('/api/my-chart', { credentials: 'same-origin' }).then(r => (r.ok ? r.json() : null))
      .then(j => { if (live && j?.born) setOwn({ born: j.born, houses: j.saturn ?? null, id: j.id }) }).catch(() => {})
    return () => { live = false }
  }, [])
  return own
}

// The next halfway point, when it comes before the next return: for most people it is the nearest date of all.
function halfwayNext(a: SaturnAnswer, now: number) {
  const { r, state } = returnNow(a, now)
  return state === 'before' ? a.halfway.find(h => h.at > now && h.at < r.signFrom) ?? null : null
}

// Saturn's house for anyone, no account: the time and place are used once by /api/saturn-house and not kept.
function HouseForm({ born, onHouses }: { born: string; onHouses: (h: SaturnHouses) => void }) {
  const [time, setTime] = useState('')
  const [place, setPlace] = useState({ city: '', lat: 0, lng: 0 })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  return (
    <form className="mform srhform" onSubmit={async e => {
      e.preventDefault()
      if (!place.city) { setErr('Pick your birth place from the list.'); return }
      setBusy(true); setErr(null)
      try {
        const res = await fetch('/api/saturn-house', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ birthDate: born, birthTime: time, birthLat: place.lat, birthLng: place.lng }) })
        if (!res.ok) setErr(await errorFrom(res))
        else { const j = await res.json(); if (j.houses) onHouses(j.houses); else setErr('We couldn’t work that one out. Check the time and place.') }
      } catch { setErr(OFFLINE_MESSAGE) }
      setBusy(false)
    }}>
      <label className="field"><span>Birth time</span><input type="time" value={time} onChange={e => setTime(e.target.value)} required /></label>
      <div className="field"><span>Birth place</span><CityAutocomplete value={place.city} onChange={(city, lat, lng) => setPlace({ city, lat, lng })} /></div>
      {err ? <p className="err" role="alert">{err}</p> : null}
      <button type="submit" className="btn wide" disabled={busy}>{busy ? 'Working it out…' : 'Show my house'}</button>
      <p className="hint center">No account needed. We use these once and don’t save them.</p>
    </form>
  )
}

function AddToCalendar({ a, r, now }: { a: SaturnAnswer; r: SaturnReturn; now: number }) {
  const ahead = r.passes.filter(p => p.at > now)
  if (!ahead.length) return null
  const page = 'https://birthchartlibrary.com/calculators/saturn-return?ref=calendar'
  const give = a.marginDays === 0 ? '' : ` Give or take ${a.marginDays === 1 ? 'a day' : `${a.marginDays} days`}.`
  const half = r.n === returnNow(a, now).r.n ? halfwayNext(a, now) : null
  const events: DayEvent[] = [...(half ? [{ at: half.at, title: `Halfway to my ${ORD[r.n]} Saturn return`, note: `Saturn is opposite where it was when I was born.${give}\nMore: ${page}` }] : []), ...ahead.map(p => ({
    at: p.at,
    title: `My ${ORD[r.n]} Saturn return${r.passes.length > 1 ? ` (pass ${r.passes.indexOf(p) + 1} of 3)` : ''}`,
    note: `Saturn is back where it was when I was born, in ${a.sign}.${give}\nWhat it means: ${page}`,
  }))]
  function save() {
    const url = URL.createObjectURL(new Blob([calendarFile(events, `saturn-${r.n}`)], { type: 'text/calendar;charset=utf-8' }))
    const el = document.createElement('a')
    el.href = url; el.download = 'saturn-return.ics'
    document.body.append(el); el.click(); el.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  return (
    <div className="srcal">
      <button type="button" className="btn ghost" onClick={save}>Add to my calendar</button>
      <a className="tlink" href={googleCalendarUrl(events[0])} target="_blank" rel="noopener noreferrer">{events.length > 1 ? 'Add the next date to Google Calendar' : 'Google Calendar'}</a>
    </div>
  )
}

export function SaturnForm({ onAnswer, widget, own }: { onAnswer: (a: SaturnAnswer, now: number) => void; widget?: boolean; own?: OwnSaturn | null }) {
  const [date, setDate] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [today, setToday] = useState<string | undefined>()
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), [])
  // A reader who already has a chart here doesn't type the date twice.
  useEffect(() => { if (own) setDate(d => d || own.born) }, [own])
  return (
    <form className="mform" onSubmit={e => {
      e.preventDefault()
      const a = date <= new Date().toISOString().slice(0, 10) ? saturnReturns(date) : null
      if (!a) { setErr('Enter a birth date from 1900 up to today.'); return }
      setErr(null)
      onAnswer(a, Date.now())
      if (!widget) track('saturn_return')
    }}>
      <label className="field">
        <span>Birth date</span>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} min={FIRST_BIRTH} max={today} required />
      </label>
      {err ? <p className="err" role="alert">{err}</p> : null}
      <button type="submit" className="btn wide">Find my Saturn return</button>
      <p className="hint center">No birth time needed. Your date stays on this device.</p>
    </form>
  )
}

export function SaturnResult({ a: byDate, now, texts, people, widget, own }: { a: SaturnAnswer; now: number; own?: OwnSaturn | null; texts?: Record<string, string>; people?: Record<string, HomePerson[]>; widget?: boolean }) {
  const born = new Date(byDate.born).toISOString().slice(0, 10)
  const mine = own?.born === born ? own : null
  const [added, setAdded] = useState<SaturnHouses | null>(null)
  const known = mine?.houses ?? added
  // With a known birth time the dates are worked out again from Saturn's exact place.
  const lon = known?.lon
  const a = useMemo(() => (lon === undefined ? byDate : saturnReturns(born, lon) ?? byDate), [byDate, born, lon])
  const half = halfwayNext(a, now)
  const current = returnNow(a, now).r.n
  const [n, setN] = useState(current)
  useEffect(() => setN(current), [current])
  const r = a.returns[n - 1]
  const h = headline(a, now)
  const paras = (key: string) => (texts?.[key] ?? '').split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)
  const same = people?.[a.sign] ?? []
  const past = (at: number) => at < now
  // The house follows the reader's own choice of house system, the same one their chart page remembers.
  const [whole, setWhole] = useState(false)
  useEffect(() => { try { setWhole(localStorage.getItem('bcl-houses') === 'W') } catch { /* private mode */ } }, [])
  const pickHouses = (w: boolean) => { setWhole(w); try { localStorage.setItem('bcl-houses', w ? 'W' : 'P') } catch { /* private mode */ } }
  const house = known ? (whole ? known.whole : known.placidus) : null
  return (
    <section className="ans sr" aria-label="Your Saturn return" style={{ ['--c' as string]: GROUP_COLOR[ELEMENT_OF[a.sign]] } as CSSProperties}>
      <div aria-live="polite">
        <h2>{h.title}</h2>
        <p className="srlead">{h.text}</p>
        {half ? <p className="srlead">Before that, you reach the halfway point: <b>{monthYear(half.at)}</b>, when you’re {half.age}.</p> : null}
      </div>
      <p className="srsign">
        <Disc disc={{ color: DISC.SATURN, icon: 'saturn' }} size={36} iconSize={20} />
        <Disc disc={{ color: GROUP_COLOR[ELEMENT_OF[a.sign]], icon: signIcon(a.sign) }} size={36} iconSize={20} />
        <span>You have <b>Saturn in {a.sign}</b>{a.otherSign ? `. It changed signs around your birthday, so it could be ${a.otherSign}: your birth time decides` : `, at ${a.degree} degree${a.degree === 1 ? '' : 's'}`}.</span>
      </p>

      <div className="srwheel">
        <SaturnWheel id="sr-you" now={now} birth={a.position} />
        <p>The white mark is where Saturn was when you were born. The coin is Saturn today. When it gets back to the mark, that’s a return.</p>
      </div>

      <div className="srpick" role="group" aria-label="Choose a return">
        {a.returns.map(x => (
          <button key={x.n} type="button" aria-pressed={x.n === n} onClick={() => setN(x.n)}>
            <b>{cap(ORD[x.n])}</b><small>Age {x.age}</small><small>{new Date(x.passes[0].at).getUTCFullYear()}</small>
          </button>
        ))}
      </div>

      <h3>The exact {r.passes.length === 1 ? 'date' : 'dates'}</h3>
      <ol className="srdates">
        {r.passes.map((p, i) => <li key={p.at} className={past(p.at) ? 'past' : undefined}><b>{fullDate(p.at)}</b><small>{r.passes.length === 1 ? 'Saturn passes once' : i === 0 ? 'First pass' : p.backward ? 'Second pass, moving backward' : 'Last pass'}{`, age ${ageOn(a.born, p.at)}`}</small></li>)}
      </ol>
      <p className="srnote">{a.marginDays === 0
        ? 'Worked out from your birth time. Depending on where you live, it could be the day before or after on your calendar.'
        : a.passesMayDiffer
        ? `Saturn turns around very close to your spot on one of these returns, so your birth time can decide whether it passes once or three times. Treat the dates as a guide.`
        : `Give or take ${a.marginDays === 1 ? 'a day' : `up to ${a.marginDays} days`}, since we don’t have your birth time.`}</p>
      {widget ? null : <AddToCalendar a={a} r={r} now={now} />}
      <PathChart a={a} r={r} now={now} />
      <h3>The wider stretch</h3>
      <p>Saturn {r.signTo < now ? 'was' : 'is'} in {a.sign} from {monthYear(r.signFrom)} to {monthYear(r.signTo)}{r.dips ? ', with a short step outside it along the way' : ''}. When people talk about a Saturn return lasting years, this is what they mean.</p>

      {texts && !widget ? (
        <>
          {texts[ORD[n]] ? <div className="srtext"><h3><Disc disc={{ color: DISC.SATURN, icon: 'saturn' }} size={36} iconSize={20} />What the {ORD[n]} one is about</h3>{paras(ORD[n])}</div> : null}
          {texts[a.sign] ? <div className="srtext tint"><h3><Disc disc={{ color: GROUP_COLOR[ELEMENT_OF[a.sign]], icon: signIcon(a.sign) }} size={36} iconSize={20} />With Saturn in {a.sign}</h3>{paras(a.sign)}<p><Link className="tlink" href={`/interpretations/saturn-in-${a.sign.toLowerCase()}`}>Read about Saturn in {a.sign}</Link></p></div> : null}
        </>
      ) : null}

      {!widget ? (
        <>
          {house && texts?.[`house-${house}`] ? (
            <div className="srtext house" style={{ ['--h' as string]: houseDisc(house).color }}>
              <h3><Disc disc={houseDisc(house)} size={36} />It shows up in your {ordinal(house)} house</h3>
              <HouseSwitch houses={{ whole, set: pickHouses }} />
              <div aria-live="polite">{paras(`house-${house}`)}</div>
              <p className="srnote">{mine?.houses ? 'From your own chart. ' : ''}{known!.whole === known!.placidus
                ? 'Your Saturn is in the same house in both systems.'
                : `In ${whole ? 'Placidus' : 'Whole Sign'}, it’s in your ${ordinal(whole ? known!.placidus : known!.whole)} house. Astrologers divide the chart in different ways, and both are widely used.`} <Link className="tlink" href="/learn/house-systems">How the two differ</Link></p>
              <p><Link className="tlink" href={mine?.houses ? (mine.id ? `/birth-chart/${mine.id}?card=saturn` : '/birth-chart?chart=mine') : '/birth-chart?ref=saturn-return'}>{mine?.houses ? 'Open your chart' : 'Make your whole chart'}</Link></p>
            </div>
          ) : (
            <div className="srgo">
              <h3>Where it shows up in your life</h3>
              <p>That depends on the house Saturn is in. Add your birth time and place to see yours, in Placidus or Whole Sign.</p>
              <HouseForm born={born} onHouses={setAdded} />
            </div>
          )}
          {same.length ? <><h3>They have Saturn in {a.sign}, too</h3><div className="pgrid">{same.map(p => <PersonCard key={p.slug} p={p} />)}</div></> : null}
          <h3>Halfway points</h3>
          <p>Between returns, Saturn reaches the opposite side of your chart. Astrologers read it as a check on how things are going. Yours: {a.halfway.map((x, i) => `${i === 2 ? 'and ' : ''}${monthYear(x.at)} (age ${x.age})`).join(', ')}. <Link className="tlink" href="/blog/the-saturn-opposition">More about the halfway point</Link></p>
        </>
      ) : null}
    </section>
  )
}
