import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'
import { BODY_KEYS, DISC, SIGN_NAMES } from '@/lib/redesign/astro'
import { BY_SPEED, RING, nearest, spot, track } from '@/lib/planet-ring'

// Lesson 13's picture (owner 12/30): you in the middle, the ten planets around you, fastest inside. Tap one and it goes once around.
// It moves only on a tap. Every planet's text and link are also in the page's list, so nothing is hidden here.
const RIN = 154, ROUT = 178
function Coin({ id, x, y, r }: { id: string; x: number; y: number; r: number }) {
  const s = r * 1.35
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={DISC[id]} />
      <svg x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${id.toLowerCase()}`} /></svg>
    </g>
  )
}

export default function PlanetRing() {
  const [sel, setSel] = useState('SUN')
  const [k, setK] = useState(1)   // how much of the trip around is done
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  function pick(id: string) {
    setSel(id)
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setK(1); return }
    setK(0)
    let t0 = 0
    const step = (t: number) => {
      t0 = t0 || t
      const u = Math.min(1, (t - t0) / 900)
      setK(1 - Math.pow(1 - u, 3))
      if (u < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    pick(nearest((e.clientX - b.left) * 360 / b.width, (e.clientY - b.top) * 360 / b.width))
  }

  const p = RING.find(x => x.id === sel)!, r = track(sel), lon = p.lon + 360 * k, a = spot(p.lon, r), b = spot(lon, r)
  return (
    <section className="dsky mrsky plsky" aria-label="The ten planets" style={{ '--k': DISC[sel] } as CSSProperties}>
      <p className="dslead">Each planet is a part of you. Tap one.</p>
      <div className="mrctl plchips" role="group" aria-label="Planet">
        {RING.map(x => (
          <button key={x.id} type="button" aria-pressed={x.id === sel} style={{ '--k': DISC[x.id] } as CSSProperties} onClick={() => pick(x.id)}>
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><Coin id={x.id} x={13} y={13} r={13} /></svg>
            {x.name}
          </button>
        ))}
      </div>
      {/* On a phone the box under the ring is below the first screen, so the meaning goes here (owner 12/30). On desktop the box has it. */}
      <p className="plnow" aria-live="polite"><b>{p.name}</b> {BODY_KEYS[sel]}</p>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`You in the middle, and ten planets around you, the fastest closest in. ${p.name} is lit.`}>
          <circle cx={180} cy={180} r={ROUT} fill="#252C58" />
          <circle cx={180} cy={180} r={RIN} fill="#141935" />
          {SIGN_NAMES.map((s, i) => {
            const [x, y] = spot(i * 30 + 15, (RIN + ROUT) / 2)
            return (
              <g key={s}>
                <path d={`M${spot(i * 30, RIN).join(' ')}L${spot(i * 30, ROUT).join(' ')}`} stroke="#4A5490" strokeWidth={1.5} />
                <svg x={x - 9.5} y={y - 9.5} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="#A3AACB" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${s.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          {BY_SPEED.map(id => <circle key={id} cx={180} cy={180} r={track(id)} fill="none" stroke="#2E3663" strokeWidth={1.5} />)}
          <g opacity={0.65}>{RING.filter(x => x.id !== sel).map(x => { const [cx, cy] = spot(x.lon, track(x.id)); return <Coin key={x.id} id={x.id} x={cx} y={cy} r={8.5} /> })}</g>
          <circle cx={180} cy={180} r={18} fill="#2E3663" />
          <text x={180} y={185.5} textAnchor="middle" fontSize={16.5} fill="#E6E9F5">You</text>
          {k === 1
            ? <circle cx={180} cy={180} r={r} fill="none" stroke={DISC[sel]} strokeWidth={5} />
            : <path d={`M${a.join(' ')}A${r} ${r} 0 ${k > 0.5 ? 1 : 0} 0 ${b.join(' ')}`} fill="none" stroke={DISC[sel]} strokeWidth={5} />}
          <circle cx={b[0]} cy={b[1]} r={18} fill="#141935" />
          <Coin id={sel} x={b[0]} y={b[1]} r={15} />
        </svg>
        <p className="srkey">Fastest on the inside, slowest on the outside.</p>
      </div>
      <div className="dsside srcap" aria-live="polite">
        <b className="plwide">{p.name}</b><small className="plwide">{BODY_KEYS[sel]}</small>
        <dl><div><dt>In one sign</dt><dd>{p.sign}</dd></div><div><dt>All the way around</dt><dd>{p.around}</dd></div></dl>
        <p>{p.whose}</p>
        <Link className="tlink" href={`/astrology-planets/${sel.toLowerCase()}`}>More about {sel === 'SUN' || sel === 'MOON' ? 'the ' : ''}{p.name}</Link>
      </div>
    </section>
  )
}
