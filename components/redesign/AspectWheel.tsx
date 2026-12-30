import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import Link from 'next/link'
import { Face } from './HomePage'
import { ASPECTS, natalOrb } from '@/lib/interpretations/aspects'
import { SIGNS_APART, groupOf } from '@/lib/aspect-lines'
import { BODY_NAME, DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { WHEEL_BODIES, apart, aspectAt, farthest, pairKey, type WheelPeople } from '@/lib/aspect-wheel'

// The picture at the top of each aspect's page (owner 12/29: version C of three). The second planet swings out to its
// angle once, then the shape that angle makes around the zodiac fades in, with the signs it joins lit up. Then the reader
// can drag it. The first planet stays at the top, in the middle of Aries, so every exact angle lands mid-sign. The
// finished picture is in the page's HTML, and every state is plain text too.
const C = 170, R_OUT = 162, R_IN = 136, R_SIGN = 149, R = 106
const f = (v: number) => Math.round(v * 10) / 10
const pt = (deg: number, r: number) => { const a = ((90 + deg) * Math.PI) / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] as const }
const arc = (from: number, to: number, r: number) => { const a = pt(from, r), b = pt(to, r); return `M${a[0]} ${a[1]}A${r} ${r} 0 0 0 ${b[0]} ${b[1]}` }
const the = (id: string) => (id === 'SUN' || id === 'MOON' ? `the ${BODY_NAME[id]}` : BODY_NAME[id])

function Glyph({ id, x, y, size, stroke, width = 2.2, opacity }: { id: string; x: number; y: number; size: number; stroke: string; width?: number; opacity?: number }) {
  return (
    <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} opacity={opacity} strokeLinecap="round" strokeLinejoin="round" overflow="visible">
      <use href={`/icons.svg?v=2#${id}`} />
    </svg>
  )
}
function Planet({ id, p }: { id: string; p: readonly [number, number] }) {
  return (
    <>
      <circle cx={p[0]} cy={p[1]} r={24} fill={DISC[id]} opacity={0.16} />
      <circle cx={p[0]} cy={p[1]} r={18} fill={DISC[id]} />
      <Glyph id={id.toLowerCase()} x={p[0]} y={p[1]} size={23} stroke="#12162E" />
    </>
  )
}

export default function AspectWheel({ start, data }: { start: string; data: WheelPeople }) {
  const home = ASPECTS[start].degree
  const [a, setA] = useState<string>('SUN')
  const [b, setB] = useState<string>('MOON')
  const [pos, setPos] = useState(home)        // degrees round from the first planet, 0 to 359
  const [shape, setShape] = useState(1)       // 0 to 1: how far the shape has faded in
  const [gliding, setGliding] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const dragging = useRef(false)
  const used = useRef(false)
  const raf = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // The reader has taken over: stop the opening move where it is.
  const take = useCallback(() => {
    used.current = true
    clearTimeout(timer.current)
    cancelAnimationFrame(raf.current)
    setGliding(false)
    setShape(1)
  }, [])

  useEffect(() => {
    const el = svg.current
    // Keeps the page still under a finger that is moving the planet (touch-action alone is not reliable inside an SVG).
    const hold = (e: TouchEvent) => { if (dragging.current && e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', hold, { passive: false })
    const ease = (ms: number, draw: (k: number) => void, then?: () => void) => {
      const t0 = performance.now()
      const step = (t: number) => {
        const k = Math.min(1, Math.max(0, (t - t0) / ms))
        draw(1 - Math.pow(1 - k, 3))
        if (k < 1) raf.current = requestAnimationFrame(step)
        else then?.()
      }
      raf.current = requestAnimationFrame(step)
    }
    // Once, when the picture is first on screen: back to the first planet, out to the angle, then the shape. It starts
    // from the finished picture so nothing jumps. A conjunction does the reverse: out, then home.
    let seen: IntersectionObserver | undefined
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const away = home ? 0 : 90
      seen = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return
        seen?.disconnect()
        timer.current = setTimeout(() => {
          if (used.current) return
          setGliding(true)
          setShape(0)
          ease(350, k => setPos(home + (away - home) * k), () => ease(650, k => setPos(away + (home - away) * k), () => {
            setGliding(false)
            ease(450, setShape)
          }))
        }, 400)
      }, { threshold: 0.6 })
      seen.observe(el)
    }
    return () => { seen?.disconnect(); el?.removeEventListener('touchmove', hold); clearTimeout(timer.current); cancelAnimationFrame(raf.current) }
  }, [home])

  const sep = apart(pos, 0), shown = Math.round(sep)
  // During the opening move the words stay on this page's aspect, and no other shape flashes by.
  const hit = gliding ? start : aspectAt(sep, a, b)
  const max = farthest(a, b)
  const tooFar = !gliding && max !== null && sep > max
  const on = hit && !tooFar ? hit : null
  const info = on ? ASPECTS[on] : null
  const kind = on ? groupOf(on) : null
  const off = info ? Math.abs(shown - info.degree) : 0
  const people = on ? (data.by[pairKey(a, b, on)] ?? []).map(i => data.people[i]) : []

  // Corners of the shape, starting from the first planet and going round the same way as the second one.
  const step = info?.degree ?? 0
  const turn = pos > 180 ? -1 : 1
  const corners = !gliding && step > 0 && step < 180 ? Array.from({ length: 360 / step }, (_, i) => ({ deg: i * step * turn, p: pt(i * step * turn, R) })) : []
  const joined = (deg: number) => !gliding && on !== null && (deg === 0 || apart(deg, 0) === step)
  // Close together, the moving planet steps inward so it never covers the other one.
  const p1 = pt(0, R), p2 = pt(pos, R - 46 * Math.min(1, Math.max(0, (26 - sep) / 14)))
  const xy = (p: readonly [number, number]) => `${p[0]} ${p[1]}`
  const label = sep > 150 ? [208, 179] : sep < 26 ? [C, 207] : [C, 179]

  const move = (e: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect()
    if (!dragging.current || !box) return
    const x = e.clientX - box.left - box.width / 2, y = box.top + box.height / 2 - e.clientY
    setPos(Math.round(((Math.atan2(y, x) * 180) / Math.PI - 90 + 720) % 360) % 360)
  }
  const drop = () => { dragging.current = false }
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: -1, ArrowDown: -1, ArrowLeft: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 }[e.key]
    if (!by) return
    e.preventDefault()
    take()
    setPos(v => (Math.round(v) + by + 360) % 360)
  }
  // Picking the planet already on the other side swaps them.
  const pick = (which: 'a' | 'b', id: string) => {
    if (!used.current) { take(); setPos(home) }
    if (which === 'a') { if (id === b) setB(a); setA(id) } else { if (id === a) setA(b); setB(id) }
  }

  return (
    <section className={`awheel k-${kind?.kind ?? 'none'}`} aria-label={`The ${ASPECTS[start].name.toLowerCase()} on a wheel`}>
      <svg ref={svg} viewBox="0 0 340 340" fontFamily="inherit" className="aw-svg" onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
        <circle cx={C} cy={C} r={R_OUT} fill="#1C2245" stroke="#2E3663" />
        <circle cx={C} cy={C} r={R_IN} fill="#151A38" stroke="#2E3663" />
        <g aria-hidden="true">
          {SIGN_NAMES.map((s, i) => {
            const lit = joined(i * 30), color = GROUP_COLOR[ELEMENT_OF[s]], u = pt(i * 30 - 15, R_OUT), v = pt(i * 30 - 15, R_IN), m = pt(i * 30, R_SIGN)
            return (
              <g key={s}>
                {lit ? <path d={arc(i * 30 - 15, i * 30 + 15, R_SIGN)} fill="none" stroke={color} strokeWidth={26} opacity={f(shape * 10) / 10 * 0.24} /> : null}
                <line x1={u[0]} y1={u[1]} x2={v[0]} y2={v[1]} stroke="#2E3663" />
                <Glyph id={s.toLowerCase()} x={m[0]} y={m[1]} size={lit ? 20 : 16} stroke={color} width={lit ? 2.6 : 2.1} opacity={lit ? 0.45 + 0.55 * shape : 0.42} />
              </g>
            )
          })}
        </g>
        {corners.length ? (
          <g className="aw-shape" opacity={shape}>
            <polygon points={corners.map(c => xy(c.p)).join(' ')} />
            <polyline points={[...corners.slice(1), corners[0]].map(c => xy(c.p)).join(' ')} />
            {corners.slice(2).map(c => <circle key={c.deg} cx={c.p[0]} cy={c.p[1]} r={joined(c.deg) ? 5 : 3.5} opacity={joined(c.deg) ? 1 : 0.45} />)}
          </g>
        ) : null}
        {on === 'conjunction' && !gliding ? <path className="aw-glow" d={`M${xy(p1)}L${xy(p2)}`} opacity={0.16 * shape} /> : null}
        {on ? <path className="aw-ray" d={`M${xy(p1)}L${xy(p2)}`} /> : null}
        <text x={label[0]} y={label[1]} textAnchor="middle" className="aw-deg">{shown}&deg;</text>
        <Planet id={a} p={p1} />
        <g
          className="aw-knob" tabIndex={0} role="slider" aria-label={`${BODY_NAME[b]}, distance from ${the(a)}`} aria-valuemin={0} aria-valuemax={180} aria-valuenow={shown}
          aria-valuetext={`${shown} degrees apart${info ? `, ${info.name.toLowerCase()}` : ''}`} onKeyDown={key}
          onPointerDown={e => { take(); dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId) }}
        >
          <circle cx={p2[0]} cy={p2[1]} r={36} fill="transparent" />
          <Planet id={b} p={p2} />
          <circle className="aw-ring" cx={p2[0]} cy={p2[1]} r={24} />
        </g>
      </svg>

      <div className="aw-side">
        <div className="aw-read">
          {/* Only the name is announced: it changes with the aspect, not with every degree. */}
          <p className="ascap"><b aria-live="polite">{tooFar ? 'Not in a real chart' : !info ? 'No major aspect' : on === start ? `${info.degree}\u00b0 apart` : info.name}</b> {info && kind ? <span>{on === start ? '' : `${info.degree}\u00b0, `}{kind.title.toLowerCase()}</span> : null}</p>
          <p>{tooFar ? <>Seen from Earth, {the(a)} and {the(b)} are never more than about {max}&deg; apart, so nobody is born with them here.</>
            : on ? SIGNS_APART[on] : <>{shown}&deg; apart. Too far from any of the five angles to count.</>}</p>
          {info && on ? (
            <p className="aw-orb">{off && !gliding ? <>{off}&deg; from exact. Close enough to count.</>
              : <>It counts up to {info.orb}&deg; from exact{natalOrb(on, 'SUN', 'MOON') > info.orb ? `, or ${natalOrb(on, 'SUN', 'MOON')}\u00b0 with the Sun or Moon` : ''}.</>}</p>
          ) : null}
        </div>
        <p className="aw-orb">Drag {the(b)} to try the other angles, or choose other planets.</p>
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
        <div className="aw-people">
          {people.length ? (
            <>
              <h2>{BODY_NAME[a]} and {BODY_NAME[b]}, {info!.name.toLowerCase()}</h2>
              <ul>{people.map(p => <li key={p.slug}><Link href={`/celebrity-birth-charts/${p.slug}`}><Face name={p.name} slug={p.slug} sign={p.sign} size={40} />{p.name}</Link></li>)}</ul>
            </>
          ) : null}
        </div>
        <Link className="btn" href={`/birth-chart?ref=${start}-top`}>See the {start}s in your chart</Link>
      </div>
    </section>
  )
}
