import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { HOME_BIRTHDAY, safeSessionSet } from '@/lib/safe-storage'
import { track } from '@/lib/track'
import { DISC, BODY_ICON } from '@/lib/redesign/astro'
import { Disc } from './Disc'

// On a one-placement page, right after the reading: "Where's your Venus?" (owner yes 1/2/2027). A birthday answers it for
// any planet in a sign, and the chart form opens with the date filled in. Houses need a birth time, so those pages use AskNext.
// The date goes to /api/twins, which stores nothing, and never into a page address.
export default function PlanetBirthday({ planetKey, planetName, planetSlug, sign }: { planetKey: string; planetName: string; planetSlug: string; sign: string }) {
  const [date, setDate] = useState('')
  const [signs, setSigns] = useState<string[] | null | 'err'>(null)
  const [busy, setBusy] = useState(false)
  const go = async (e: FormEvent) => {
    e.preventDefault()
    if (!date || busy) return
    setBusy(true)
    // v=2: answers saved by the network before 1/2/2027 have no planets in them.
    const got = await fetch(`/api/twins?date=${encodeURIComponent(date)}&v=2`).then(r => (r.ok ? r.json() : null)).catch(() => null)
    setBusy(false)
    const mine: string[] | undefined = got?.planets?.[planetKey]
    setSigns(mine?.length ? mine : 'err')
    if (mine?.length) { safeSessionSet(HOME_BIRTHDAY, date); track('planet_birthday') }
  }
  const same = Array.isArray(signs) && signs.length === 1 && signs[0] === sign
  return (
    <section className="lsec bday" data-birth aria-labelledby="yours-h">
      <h2 id="yours-h">Where’s your {planetName}?</h2>
      <form onSubmit={go}>
        <label htmlFor="planet-date">Your birthday</label>
        <div className="datein">
          <input id="planet-date" type="date" value={date} onChange={e => { setDate(e.target.value); setSigns(null) }} required />
          <button className="btn" type="submit" disabled={busy}>Find it</button>
        </div>
      </form>
      <div aria-live="polite">
        {signs === 'err' ? <p className="bdayerr">That didn’t work. Check the date and try again.</p> : null}
        {Array.isArray(signs) ? (
          <div className="bdayres">
            <div className="signs2"><div>
              <Disc disc={{ color: DISC[planetKey] ?? DISC.RISING, icon: BODY_ICON[planetKey] }} size={36} />
              <span><b>{signs.join(' or ')}</b><small>Your {planetName}{same ? ', the one you just read about' : ''}</small></span>
            </div></div>
            {signs.length > 1 ? <p className="next">It changed signs around that day. Your birth time and place settle it.</p> : null}
            {signs.filter(s => s !== sign).map(s => <Link key={s} className="more" href={`/interpretations/${planetSlug}-in-${s.toLowerCase()}`}>Read {planetName} in {s}</Link>)}
            <Link className="btn" href="/birth-chart?new=1&ref=planet-birthday">See my whole chart</Link>
            <small className="free">Free, and no account needed.</small>
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** One question and one button, where a birthday alone can't answer: houses, and two people. */
export function AskNext({ title, text, href, button }: { title: string; text: string; href: string; button: string }) {
  return (
    <section className="lsec asknext">
      <h2>{title}</h2>
      <p>{text}</p>
      <Link className="btn" href={href}>{button}</Link>
    </section>
  )
}
