import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import Link from 'next/link'
import { Face } from './HomePage'
import { ASPECTS, ASPECT_ORDER, natalOrb } from '@/lib/interpretations/aspects'
import { BODY_NAME, DISC, ELEMENT_OF, SIGN_NAMES } from '@/lib/redesign/astro'
import { WHEEL_BODIES, apart, aspectAt, farthest, pairKey, possible, type WheelPeople } from '@/lib/aspect-wheel'

// Drag one planet around the circle and watch the aspects come and go. The first planet stays at the top, in the middle
// of a sign, so an exact trine always lands on a sign of the same element. Every state is plain text too, and the first
// one is in the page's HTML.
const C = 170, R_OUT = 162, R_IN = 136, R_ZONE = 129, R_PLANET = 100
const EL: Record<string, string> = { Fire: '#FF8A65', Earth: '#8FCB8F', Air: '#F2D16B', Water: '#5FA8F0' }
const TONE: Record<string, string> = { harmonious: '#5b8def', challenging: '#e2685d', neutral: '#9AA8FF' }
const f = (v: number) => Math.round(v * 10) / 10
const pt = (deg: number, r: number) => { const a = ((90 + deg) * Math.PI) / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] as const }
const arc = (from: number, to: number, r: number) => { const a = pt(from, r), b = pt(to, r); return `M${a[0]} ${a[1]}A${r} ${r} 0 0 0 ${b[0]} ${b[1]}` }
const the = (id: string) => (id === 'SUN' || id === 'MOON' ? `the ${BODY_NAME[id]}` : BODY_NAME[id])
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function Planet({ id, deg, r = R_PLANET }: { id: string; deg: number; r?: number }) {
  const [x, y] = pt(deg, r)
  return (
    <>
      <circle cx={x} cy={y} r={18} fill={DISC[id]} />
      <svg x={x - 12} y={y - 12} width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" overflow="visible">
        <use href={`/icons.svg?v=1#${id.toLowerCase()}`} />
      </svg>
    </>
  )
}

export default function AspectWheel({ start, known, data }: { start: string; known: Record<string, string>; data: WheelPeople }) {
  const [a, setA] = useState<string>('SUN')
  const [b, setB] = useState<string>('MOON')
  const [pos, setPos] = useState(ASPECTS[start].degree)   // degrees round from the first planet, 0 to 359
  const svg = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)

  // Keeps the page still under a finger that is moving the planet (touch-action alone is not reliable inside an SVG).
  useEffect(() => {
    const el = svg.current
    const hold = (e: TouchEvent) => { if (dragging.current && e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', hold, { passive: false })
    return () => el?.removeEventListener('touchmove', hold)
  }, [])

  const sep = apart(pos, 0)
  const hit = aspectAt(sep, a, b)
  const info = hit ? ASPECTS[hit] : null
  const max = farthest(a, b)
  const tooFar = max !== null && sep > max
  const off = info ? Math.abs(sep - info.degree) : 0
  const names = `${BODY_NAME[a]} and ${BODY_NAME[b]}`
  const people = hit && !tooFar ? (data.by[pairKey(a, b, hit)] ?? []).map(i => data.people[i]) : []
  // Close together, the moving planet steps inward so it never covers the other one.
  const r2 = R_PLANET - 46 * Math.min(1, Math.max(0, (26 - sep) / 14))
  const p1 = pt(0, R_PLANET), p2 = pt(pos, r2)

  const move = (e: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect()
    if (!dragging.current || !box) return
    const x = e.clientX - box.left - box.width / 2, y = box.top + box.height / 2 - e.clientY
    setPos(Math.round(((Math.atan2(y, x) * 180) / Math.PI - 90 + 720) % 360) % 360)
  }
  const key = (e: KeyboardEvent) => {
    const step = { ArrowRight: -1, ArrowDown: -1, ArrowLeft: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 }[e.key]
    if (!step) return
    e.preventDefault()
    setPos(v => (v + step + 360) % 360)
  }
  // Picking the planet already on the other side swaps them.
  const pick = (which: 'a' | 'b', id: string) => {
    if (which === 'a') { if (id === b) setB(a); setA(id) } else { if (id === a) setA(b); setB(id) }
  }

  return (
    <section className="lsec awheel" aria-labelledby="wheel-h">
      <h2 id="wheel-h">Try it: move a planet</h2>
      <p className="lede">Drag {the(b)} around the circle. The colored bands show where two planets are close enough to count.</p>

      <div className="aw-pick">
        {(['a', 'b'] as const).map(w => (
          <label key={w}>
            <span>{w === 'a' ? 'First planet' : 'Second planet'}</span>
            <select value={w === 'a' ? a : b} onChange={e => pick(w, e.target.value)}>
              {WHEEL_BODIES.map(id => <option key={id} value={id}>{BODY_NAME[id]}</option>)}
            </select>
          </label>
        ))}
      </div>

      <div className="aw-jump" role="group" aria-label="Jump to an aspect">
        {ASPECT_ORDER.map(s => <button key={s} type="button" aria-pressed={s === hit && !tooFar} onClick={() => setPos(ASPECTS[s].degree)}>{cap(s)} <small>{ASPECTS[s].degree}&deg;</small></button>)}
      </div>

      <div className="aw-body">
        <svg ref={svg} viewBox="0 0 340 340" fontFamily="inherit" className="aw-svg" onPointerMove={move} onPointerUp={() => { dragging.current = false }} onPointerCancel={() => { dragging.current = false }}>
          <circle cx={C} cy={C} r={R_IN} fill="#151A38" stroke="#2E3663" />
          {SIGN_NAMES.map((s, i) => {
            const o1 = pt(i * 30 - 15, R_OUT), o2 = pt(i * 30 + 15, R_OUT), i2 = pt(i * 30 + 15, R_IN), i1 = pt(i * 30 - 15, R_IN), m = pt(i * 30, (R_OUT + R_IN) / 2)
            return (
              <g key={s} aria-hidden="true">
                <path d={`M${o1[0]} ${o1[1]}A${R_OUT} ${R_OUT} 0 0 0 ${o2[0]} ${o2[1]}L${i2[0]} ${i2[1]}A${R_IN} ${R_IN} 0 0 1 ${i1[0]} ${i1[1]}Z`} fill="#1C2245" stroke="#2E3663" />
                <svg x={m[0] - 8} y={m[1] - 8} width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={EL[ELEMENT_OF[s]]} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=1#${s.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          {ASPECT_ORDER.filter(s => possible(s, a, b)).flatMap(s => {
            const d = ASPECTS[s].degree, o = natalOrb(s, a, b)
            return (d === 0 || d === 180 ? [d] : [d, 360 - d]).map(c => (
              <path key={`${s}${c}`} d={arc(c - o, c + o, R_ZONE)} fill="none" stroke={TONE[ASPECTS[s].nature]} strokeWidth={s === hit ? 9 : 5} opacity={s === hit ? 1 : 0.4} />
            ))
          })}
          {info && !tooFar ? <line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={TONE[info.nature]} strokeWidth={3} strokeDasharray={info.nature === 'challenging' ? '7 5' : undefined} /> : null}
          <text x={C} y={C + 7} textAnchor="middle" className="aw-deg">{sep}&deg;</text>
          <Planet id={a} deg={0} />
          <g
            className="aw-knob" tabIndex={0} role="slider" aria-label={`${BODY_NAME[b]}, distance from ${the(a)}`} aria-valuemin={0} aria-valuemax={180} aria-valuenow={sep}
            aria-valuetext={`${sep} degrees apart${info && !tooFar ? `, ${info.name.toLowerCase()}` : ''}`} onKeyDown={key}
            onPointerDown={e => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId) }}
          >
            <circle cx={p2[0]} cy={p2[1]} r={32} fill="transparent" />
            <circle className="aw-ring" cx={p2[0]} cy={p2[1]} r={23} />
            <Planet id={b} deg={pos} r={r2} />
          </g>
        </svg>

        <div className="aw-read">
          {/* Only the name is announced: it changes with the aspect, not with every degree. */}
          <p className="aw-name" aria-live="polite" style={info && !tooFar ? { color: TONE[info.nature] } : undefined}>{tooFar ? 'Not in a real chart' : info ? info.name : 'No major aspect'}</p>
            {tooFar ? (
                <p>Seen from Earth, {the(a)} and {the(b)} are never more than about {max}&deg; apart, so nobody is born with them here.</p>
            ) : info ? (
                <p>{off === 0 ? (info.degree === 0 ? 'In the same spot.' : `Exactly ${info.degree}\u00b0 apart.`) : `${sep}\u00b0 apart, ${off}\u00b0 from exact. Close enough to count.`} {known[hit!]}</p>
            ) : (
                <p>{sep}&deg; apart. Too far from any of the five angles to count.</p>
            )}
          {people.length ? (
            <div className="aw-people">
              <h3>{names}, {info!.name.toLowerCase()}</h3>
              <ul>{people.map(p => <li key={p.slug}><Link href={`/celebrity-birth-charts/${p.slug}`}><Face name={p.name} slug={p.slug} sign={p.sign} size={40} />{p.name}</Link></li>)}</ul>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
