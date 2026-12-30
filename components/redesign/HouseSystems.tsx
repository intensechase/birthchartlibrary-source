import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { BODIES } from '@/lib/birth-sky'
import { DISC, SIGN_NAMES, houseColor, ordinal } from '@/lib/redesign/astro'
import { widthOf } from '@/lib/house-sky'
import { PLACE, SYSTEMS, between, cuspsOf, houseBy, movedBy, wheelAt, wheelSlice, type SystemId } from '@/lib/house-systems'

// Lesson 16's picture (owner 12/30, version A of three): Frida Kahlo's chart in three house systems. The lines slide, the planets
// stay, and the ones that change house stay bright. It moves only on a tap; the first state is in the page's HTML.
const RIN = 46, RMID = 140, ROUT = 176

export default function HouseSystems() {
  const [sys, setSys] = useState<SystemId>('P')
  const [cusps, setCusps] = useState(cuspsOf('P'))
  const now = useRef(cusps)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  function pick(id: SystemId) {
    setSys(id)
    cancelAnimationFrame(raf.current)
    const from = now.current, to = cuspsOf(id), show = (c: number[]) => { now.current = c; setCusps(c) }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    let t0 = 0
    const step = (t: number) => {
      t0 = t0 || t
      const u = Math.min(1, (t - t0) / 650)
      show(u === 1 ? to : between(from, to, 1 - Math.pow(1 - u, 3)))
      if (u < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  const moved = movedBy(sys), n = moved.length, name = SYSTEMS.find(s => s.id === sys)!.name
  return (
    <section className="dsky mrsky hssky" aria-label="One chart in three house systems">
      <p className="dslead">Switch systems in <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link>{'\u2019'}s chart and watch the house lines move.</p>
      <div className="mrctl">
        <div className="hsseg" role="group" aria-label="House system">
          {SYSTEMS.map(s => <button key={s.id} type="button" aria-pressed={s.id === sys} onClick={() => pick(s.id)}>{s.name}</button>)}
        </div>
        <p className="hsnow" aria-live="polite">{n ? <><b>{n} of 10 planets</b> {n === 1 ? 'changes' : 'change'} house</> : <><b>Placidus</b> is what this site uses</>}</p>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`Frida Kahlo\u2019s chart in ${name} houses`}>
          <circle cx={180} cy={180} r={ROUT} fill="#252C58" />
          <circle cx={180} cy={180} r={RMID} fill="#141935" />
          {SIGN_NAMES.map((s, i) => {
            const [x, y] = wheelAt(i * 30 + 15, (RMID + ROUT) / 2)
            return (
              <g key={s}>
                <path d={`M${wheelAt(i * 30, RMID).join(' ')}L${wheelAt(i * 30, ROUT).join(' ')}`} stroke="#4A5490" strokeWidth={1.5} />
                <svg x={x - 10} y={y - 10} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#A3AACB" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${s.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          {cusps.slice(1).map((c, i) => {
            const h = i + 1, w = widthOf(cusps, h), [x, y] = wheelAt(c + w / 2, 60)
            return (
              <g key={h}>
                <path d={wheelSlice(c, c + w, RIN, RMID)} fill={houseColor(h)} fillOpacity={0.14} />
                <path d={`M${wheelAt(c, RIN).join(' ')}L${wheelAt(c, RMID).join(' ')}`} stroke="#C3CBFF" strokeWidth={1.5} />
                <text x={x} y={y + 5.5} textAnchor="middle" fontSize={15.5} fontWeight={700} fill="#EEF0FA">{h}</text>
              </g>
            )
          })}
          <circle cx={180} cy={180} r={RIN} fill="#0F1328" stroke="#59639F" />
          <path d={`M${180 - ROUT} 180H${180 - RMID}`} stroke={DISC.RISING} strokeWidth={4} />
          {BODIES.map(b => {
            const [x, y] = wheelAt(...PLACE[b.id])
            return (
              <g key={b.id} className="hspl" opacity={!n || moved.includes(b.id) ? 1 : 0.35}>
                <circle cx={x} cy={y} r={14} fill={DISC[b.id]} />
                <svg x={x - 9.5} y={y - 9.5} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${b.id.toLowerCase()}`} /></svg>
              </g>
            )
          })}
        </svg>
        <p className="srkey">The short line at the left is the rising degree. It never moves.</p>
      </div>
      <ul className="dsside srcap hsmoved">
        {BODIES.map(b => {
          const a = houseBy('P', b.id), h = houseBy(sys, b.id)
          return <li key={b.id} className={n && a === h ? 'same' : undefined} style={{ '--k': DISC[b.id] } as CSSProperties}><i />{b.name}<b>{a === h ? ordinal(a) : <>{ordinal(a)} <span aria-label="to">{'\u2192'}</span> {ordinal(h)}</>}</b></li>
        })}
      </ul>
    </section>
  )
}
