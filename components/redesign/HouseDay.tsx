import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Link from 'next/link'
import { DISC, ELEMENT_OF, GROUP_COLOR, HOUSE_KEYS, SIGN_NAMES, houseColor, ordinal } from '@/lib/redesign/astro'
import { BORN, LAST, clockAt, signAt, skyAt } from '@/lib/day-sky'
import { HOUSE_BLOCKS, cuspsAt, houseAt, widthOf } from '@/lib/house-sky'

// Lesson 14's picture (owner 12/30): drag through the day Frida Kahlo was born. The Sun stays in Cancer and goes through all
// twelve houses. The bar's blocks are the houses. The first state, her birth time, is in the page's HTML.
const C = 180, RIN = 46, RMID = 140, ROUT = 176, RSUN = 106
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n: number) => ((x % n) + n) % n
const at = (lon: number, asc: number, r: number): [number, number] => {
  const a = (180 + lon - asc) * Math.PI / 180
  return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))]
}
const slice = (a: number, b: number, asc: number, r: number, R: number) =>
  `M${at(a, asc, R).join(' ')}A${R} ${R} 0 0 0 ${at(b, asc, R).join(' ')}L${at(b, asc, r).join(' ')}A${r} ${r} 0 0 1 ${at(a, asc, r).join(' ')}Z`
const pct = (v: number) => `${f(v / LAST * 1000) / 10}%`
const HOURS: [number, string][] = [[0, 'midnight'], [12, '6 a.m.'], [24, 'noon'], [36, '6 p.m.']]
const HOUSES = Array.from({ length: 12 }, (_, i) => i + 1)

export default function HouseDay() {
  const [v, setV] = useState(BORN)
  const now = useRef(BORN)
  const raf = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const used = useRef(false)
  const dragging = useRef(false)
  const svg = useRef<SVGSVGElement>(null)
  const show = useCallback((x: number) => { now.current = x; setV(x) }, [])
  const stop = useCallback(() => { used.current = true; clearTimeout(timer.current); cancelAnimationFrame(raf.current) }, [])
  const glide = useCallback((to: number, then?: () => void) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const from = now.current, t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(from + (to - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
      else then?.()
    }
    raf.current = requestAnimationFrame(step)
  }, [show])

  // Once, when the picture is first on screen: a small slide ahead and back, to show that it moves.
  useEffect(() => {
    const el = svg.current
    const hold = (e: TouchEvent) => { if (dragging.current && e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', hold, { passive: false })
    let seen: IntersectionObserver | undefined
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      seen = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return
        seen?.disconnect()
        timer.current = setTimeout(() => { if (!used.current) glide(21.5, () => { timer.current = setTimeout(() => glide(BORN), 500) }) }, 700)
      }, { threshold: 0.7 })
      seen.observe(el)
    }
    return () => { seen?.disconnect(); el?.removeEventListener('touchmove', hold); clearTimeout(timer.current); cancelAnimationFrame(raf.current) }
  }, [glide])

  // Dragging the Sun: the time, near the current one, whose Sun is closest to the finger.
  const drag = (e: PointerEvent) => {
    const box = svg.current?.getBoundingClientRect()
    if (!dragging.current || !box) return
    const z = 360 / box.width
    const want = Math.atan2(C - (e.clientY - box.top) * z, (e.clientX - box.left) * z - C) * 180 / Math.PI
    let best = now.current, gap = Infinity
    for (let x = Math.max(0, now.current - 12); x <= Math.min(LAST, now.current + 12); x += 0.05) {
      const [s, , a] = skyAt(x), g = Math.abs(mod(180 + s - a - want + 180, 360) - 180)
      if (g < gap) { gap = g; best = x }
    }
    show(best)
  }
  const drop = () => { dragging.current = false }

  const [sun, , asc] = skyAt(v), cusps = cuspsAt(v), house = houseAt(cusps, sun), sign = signAt(sun), sp = at(sun, asc, RSUN)
  const home = Math.abs(v - BORN) < 0.09, tint = houseColor(house), signTint = GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[sign]]]
  return (
    <section className="dsky mrsky hdsky" aria-label="The Sun through the twelve houses in one day" style={{ '--k': tint } as CSSProperties}>
      <p className="dslead">Drag the Sun through the day <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link> was born. Its sign stays the same. Its house changes about every two hours.</p>
      <div className="mrctl">
        <div className="dsclock">
          <b>{clockAt(v)}</b>
          {home ? <small>her birth time</small> : <button type="button" onClick={() => { stop(); glide(BORN) }}>Back to her birth time</button>}
        </div>
        <div className="dsbar">
          {HOUSE_BLOCKS.map(b => <i key={b.from} className={v >= b.from && (v < b.to || b.to === LAST) ? 'seg on' : 'seg'} style={{ left: pct(b.from), width: `calc(${pct(b.to - b.from)} - 2px)`, background: houseColor(b.house) }} />)}
          <i className="born" style={{ left: pct(BORN) }} />
          <input
            type="range" min={0} max={LAST} step={1 / 6} value={v} aria-label="Time of day on July 6, 1907"
            aria-valuetext={`${clockAt(v)}, Sun in ${SIGN_NAMES[sign]} in the ${ordinal(house)} house`}
            onChange={e => { stop(); show(Number(e.target.value)) }}
          />
        </div>
        <div className="dshours" aria-hidden="true">{HOURS.map(([x, t]) => <span key={t} style={{ left: pct(x) }}>{t}</span>)}</div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`The twelve houses over Coyoacan at ${clockAt(v)}: the Sun is in the ${ordinal(house)} house`}>
          <circle cx={C} cy={C} r={ROUT} fill="#252C58" />
          <circle cx={C} cy={C} r={RMID} fill="#141935" />
          <path d={`M${C - RMID} ${C}A${RMID} ${RMID} 0 0 1 ${C + RMID} ${C}Z`} fill="#33407F" />
          <path d={slice(sign * 30, sign * 30 + 30, asc, RMID, ROUT)} fill={signTint} opacity={0.85} />
          {SIGN_NAMES.map((s, i) => {
            const [x, y] = at(i * 30 + 15, asc, (RMID + ROUT) / 2)
            return (
              <g key={s}>
                <path d={`M${at(i * 30, asc, RMID).join(' ')}L${at(i * 30, asc, ROUT).join(' ')}`} stroke="#4A5490" strokeWidth={1.5} />
                <svg x={f(x - 10)} y={f(y - 10)} width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={i === sign ? '#12162E' : '#A3AACB'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${s.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          <path d={slice(cusps[house], cusps[house] + widthOf(cusps, house), asc, RIN, RMID)} fill={tint} opacity={0.42} />
          {HOUSES.map(h => {
            const [x, y] = at(cusps[h] + widthOf(cusps, h) / 2, asc, 61), on = h === house
            return (
              <g key={h}>
                <path d={`M${at(cusps[h], asc, RIN).join(' ')}L${at(cusps[h], asc, RMID).join(' ')}`} stroke="#6670B0" />
                <text x={x} y={f(y + 5.5)} textAnchor="middle" fontSize={on ? 18 : 15.5} fontWeight={on ? 700 : 400} fill={on ? '#EEF0FA' : '#C3CBFF'}>{h}</text>
              </g>
            )
          })}
          <circle cx={C} cy={C} r={RIN} fill="#0F1328" stroke="#6670B0" />
          <line x1={2} y1={C} x2={358} y2={C} stroke="#9AA8FF" strokeWidth={2} />
          <text x={C} y={C - 9} textAnchor="middle" fontSize={15.5} fill="#C3CBFF">sky</text>
          <text x={C} y={C + 20} textAnchor="middle" fontSize={15.5} fill="#A3AACB">ground</text>
          <g
            className="dssun" onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}
            onPointerDown={e => { stop(); dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId) }}
          >
            <circle cx={sp[0]} cy={sp[1]} r={34} fill="transparent" />
            <circle cx={sp[0]} cy={sp[1]} r={17} fill={DISC.SUN} />
            <svg x={f(sp[0] - 11)} y={f(sp[1] - 11)} width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href="/icons.svg?v=2#sun" /></svg>
            <circle className="aw-ring" cx={sp[0]} cy={sp[1]} r={24} />
          </g>
        </svg>
        <p className="srkey">The line across the middle is the horizon.</p>
      </div>
      <div className="dsside srcap">
        <div className="dstiles hdtiles">
          <div className="dstile" style={{ '--k': signTint } as CSSProperties}><small className="role">Sun{'\u2019'}s sign</small><b>{SIGN_NAMES[sign]}</b><small>the same all day</small></div>
          <div className="dstile" aria-live="polite"><small className="role">Sun{'\u2019'}s house</small><b>{ordinal(house)}</b><small>{HOUSE_KEYS[house]}</small></div>
        </div>
      </div>
    </section>
  )
}
