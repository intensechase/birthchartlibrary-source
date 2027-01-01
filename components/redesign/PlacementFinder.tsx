import { useRef, useState } from 'react'
import Link from 'next/link'
import { PLANET_KEYS, SIGN_LIST } from '@/lib/constants'
import { entryHref, type Openings } from '@/lib/interp-finder'
import { BODY_ICON, BODY_NAME, DISC, ELEMENT_OF, GROUP_COLOR, HOUSE_KEYS, ordinal, signIcon } from '@/lib/redesign/astro'
import { Disc } from './Disc'

// Lesson 21's picture (1/1/2027): who, how, where. Pick all three and read how the two entries open; the house can be left out.
const LILAC = '#C9CFEA'

export default function PlacementFinder({ openings }: { openings: Openings }) {
  const [planet, setPlanet] = useState('SUN'), [sign, setSign] = useState('Leo'), [house, setHouse] = useState(9)
  const [all, setAll] = useState<{ key: string; text: string } | 'wait' | 'fail' | null>(null), asked = useRef('')
  const name = BODY_NAME[planet], key = `${planet}|${sign}|${house}`, color = GROUP_COLOR[ELEMENT_OF[sign]]
  const pick = (set: () => void) => { set(); setAll(null); asked.current = '' }
  const together = async () => {
    asked.current = key; setAll('wait')
    try {
      const r = await fetch(`/api/interpretation?planet=${planet}&sign=${sign}&house=${house}`), d = r.ok ? await r.json() : null
      if (asked.current === key) setAll(d?.combined ? { key, text: d.combined } : 'fail')
    } catch { if (asked.current === key) setAll('fail') }
  }
  return (
    <section className="dsky pfsky" aria-label="Look up a placement">
      <div className="pftrio">
        <label style={{ ['--k' as string]: DISC[planet] }}><small>Who</small><Disc disc={{ color: DISC[planet], icon: BODY_ICON[planet] }} size={60} iconSize={38} /><b>{name}</b>
          <select aria-label="Who: the planet" value={planet} onChange={e => { const v = e.target.value; pick(() => setPlanet(v)) }}>{PLANET_KEYS.map(k => <option key={k} value={k}>{BODY_NAME[k]}</option>)}</select></label>
        <label style={{ ['--k' as string]: color }}><small>How</small><Disc disc={{ color, icon: signIcon(sign) }} size={60} iconSize={38} /><b>{sign}</b>
          <select aria-label="How: the sign" value={sign} onChange={e => { const v = e.target.value; pick(() => setSign(v)) }}>{SIGN_LIST.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
        <label style={{ ['--k' as string]: LILAC }}><small>Where</small><Disc disc={{ color: LILAC, text: house ? String(house) : '?', house: house || 1 }} size={60} /><b>{house ? `${ordinal(house)} house` : 'Not sure'}</b>
          <select aria-label="Where: the house" value={house} onChange={e => { const v = Number(e.target.value); pick(() => setHouse(v)) }}><option value={0}>I don&rsquo;t know my house</option>{HOUSE_KEYS.slice(1).map((t, i) => <option key={t} value={i + 1}>{ordinal(i + 1)} house: {t}</option>)}</select></label>
      </div>
      <div className="pfout">
        <div aria-live="polite">
          <div className="pfent" style={{ ['--k' as string]: color }}><b>{name} in {sign}</b><p>{openings[planet]?.[SIGN_LIST.indexOf(sign as never)]}</p><Link href={entryHref(planet, sign)}>Read {name} in {sign}</Link></div>
          {house
            ? <div className="pfent" style={{ ['--k' as string]: LILAC }}><b>{name} in the {ordinal(house)} house</b><p>{openings[planet]?.[11 + house]}</p><Link href={entryHref(planet, house)}>Read {name} in the {ordinal(house)} house</Link></div>
            : <div className="pfent" style={{ ['--k' as string]: LILAC }}><b>No house yet</b><p>The sign is enough to start with. Finding the house takes a birth time.</p><Link href="/blog/what-to-do-without-birth-time">What you can read without one</Link></div>}
          {all && typeof all === 'object' && all.key === key ? <div className="pfent pfall"><b>{name} in {sign} in the {ordinal(house)} house</b><small>Here&rsquo;s how someone with all three might come across.</small>{all.text.replace(/\r\n/g, '\n').split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div> : null}
          {all === 'fail' ? <p className="pffail">That one didn&rsquo;t load. It&rsquo;s also on the <Link href={entryHref(planet, sign)}>{name} in {sign}</Link> page, listed by house.</p> : null}
        </div>
        {house && (all === null || all === 'wait') ? <button type="button" className="pfmore" disabled={all === 'wait'} onClick={together}>{all === 'wait' ? 'Opening\u2026' : 'Read all three together'}</button> : null}
      </div>
      <p className="pfmine"><span>Don&rsquo;t know yours?</span> <Link href="/birth-chart?ref=interp-index" className="btn">Make my chart</Link></p>
    </section>
  )
}
