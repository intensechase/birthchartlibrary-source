import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { DISC } from '@/lib/redesign/astro'
import { DARK, EIGHT, LIT, litAt, litPath, phaseOf } from '@/lib/moon-phases'

// Lesson 35's picture (owner 12/30, version A of three): drag the Moon around you, or slide. Its lit half always faces the Sun, on the left;
// the Moon above the wheel is what you'd see from the middle. Each slice is one phase and shows the Moon as that phase starts.
const C = 180, RIN = 50, ROUT = 148, RMINI = 92, RMOON = 122, START = 62, TOP = 20   // TOP: the drawing is cropped, so its first row is 20, not 0
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
const at = (e: number, r: number): [number, number] => { const a = (180 + e) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (i: number) => `M${at(i * 45, ROUT).join(' ')}A${ROUT} ${ROUT} 0 0 0 ${at(i * 45 + 45, ROUT).join(' ')}L${at(i * 45 + 45, RIN).join(' ')}A${RIN} ${RIN} 0 0 1 ${at(i * 45, RIN).join(' ')}Z`
const Face = ({ e, r }: { e: number; r: number }) => <><circle r={r} fill={DARK} /><path d={litPath(e, r)} fill={LIT} /></>

export default function MoonPhases() {
  const [e, setE] = useState(START)
  const now = useRef(START)
  const raf = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dragging = useRef(false)
  const svg = useRef<SVGSVGElement>(null)
  const show = useCallback((x: number) => { now.current = mod(x); setE(mod(x)) }, [])
  const stop = useCallback(() => { clearTimeout(timer.current); cancelAnimationFrame(raf.current) }, [])
  const glide = useCallback((to: number, then?: () => void) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const from = now.current, way = mod(to - from + 180) - 180, t0 = performance.now()   // the short way around
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(from + way * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
      else then?.()
    }
    raf.current = requestAnimationFrame(step)
  }, [show])

  // Once, when the picture is first on screen: a small move ahead and back, to show that it moves.
  useEffect(() => {
    const el = svg.current, hold = (t: TouchEvent) => { if (dragging.current && t.cancelable) t.preventDefault() }
    el?.addEventListener('touchmove', hold, { passive: false })
    let seen: IntersectionObserver | undefined
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      seen = new IntersectionObserver(es => {
        if (!es.some(x => x.isIntersecting)) return
        seen?.disconnect()
        timer.current = setTimeout(() => { if (now.current === START) glide(START + 50, () => { timer.current = setTimeout(() => glide(START), 500) }) }, 700)
      }, { threshold: 0.4 })
      seen.observe(el)
    }
    return () => { seen?.disconnect(); el?.removeEventListener('touchmove', hold); stop() }
  }, [glide, stop])

  const spot = (p: { clientX: number; clientY: number }) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (p.clientX - b.left) * z - C, y = C - TOP - (p.clientY - b.top) * z
    return { e: mod(Math.atan2(y, x) * 180 / Math.PI - 180), r: Math.hypot(x, y) }
  }
  // A tap on a slice sends the Moon to the middle of that phase.
  const tap = (p: MouseEvent) => { const s = spot(p); if (s.r > RIN - 8 && s.r < ROUT + 14) { stop(); glide(phaseOf(s.e) * 45 + 22.5) } }
  const drop = () => { dragging.current = false }

  const i = phaseOf(e), { name, said } = EIGHT[i], degrees = Math.floor(e), lit = litAt(e), [mx, my] = at(e, RMOON)
  return (
    <section className="dsky mrsky phsky" aria-label="The Moon through its eight phases">
      <p className="dslead">Slide, or drag the Moon around you. Half is always lit, but you rarely see all of that half.</p>
      <div className="mrctl">
        <div className="dsbar">
          {EIGHT.map((p, n) => <i key={p.name} className={n === i ? 'seg on' : 'seg'} style={{ left: `${n * 12.5}%`, width: 'calc(12.5% - 2px)' }} />)}
          <input
            type="range" min={0} max={359} step={1} value={degrees} aria-label="How far the Moon is ahead of the Sun, in degrees"
            aria-valuetext={`${degrees} degrees ahead of the Sun, ${name} phase, ${lit}% lit`} onChange={x => { stop(); show(Number(x.target.value)) }}
          />
        </div>
        <div className="phnow">
          <svg viewBox="-40 -40 80 80" role="img" aria-label={`What you see: the Moon ${lit}% lit`}><Face e={e} r={40} /></svg>
          <p><b>{name}</b><small>{degrees}&deg; ahead of the Sun, {lit}% lit</small></p>
          <p className="phsay">People born in this phase are said to {said}.</p>
        </div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox={`0 ${TOP} 360 320`} role="img" fontFamily="inherit" onClick={tap} aria-label={`You in the middle, the Sun on the left, and the Moon in its ${name} phase`}>
          <defs><radialGradient id="phsun" gradientUnits="userSpaceOnUse" cx={15} cy={C} r={150}><stop offset="0" stopColor={DISC.SUN} stopOpacity={0.55} /><stop offset="1" stopColor={DISC.SUN} stopOpacity={0} /></radialGradient></defs>
          <rect x={-140} y={20} width={310} height={320} fill="url(#phsun)" />
          {EIGHT.map((p, n) => {
            const on = n === i, [x, y] = at(n * 45 + 22.5, RMINI)
            return (
              <g key={p.name}>
                <path d={slice(n)} fill={on ? '#5A68B8' : '#252C58'} fillOpacity={on ? 1 : 0.8} stroke="#0F1328" strokeWidth={2} />
                {on ? null : <g transform={`translate(${x} ${y})`} opacity={0.85}><Face e={n * 45} r={13} /></g>}
              </g>
            )
          })}
          <circle cx={15} cy={C} r={14} fill={DISC.SUN} />
          <svg x={5.5} y={C - 9.5} width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href="/icons.svg?v=2#sun" /></svg>
          <circle cx={C} cy={C} r={21} fill="#2E3663" /><text x={C} y={C + 5} textAnchor="middle" fontSize={15} fill="#E6E9F5">You</text>
          <g
            className="dssun" onClick={x => x.stopPropagation()} onPointerUp={drop} onPointerCancel={drop}
            onPointerMove={x => { if (dragging.current) show(spot(x).e) }}
            onPointerDown={(x: PointerEvent<SVGGElement>) => { stop(); dragging.current = true; x.currentTarget.setPointerCapture(x.pointerId) }}
          >
            <circle cx={mx} cy={my} r={32} fill="transparent" />
            <circle cx={mx} cy={my} r={17} fill={DARK} /><path d={`M${mx} ${f(my - 17)}A17 17 0 0 0 ${mx} ${f(my + 17)}Z`} fill="#F7E3AE" />
            <circle className="aw-ring" cx={mx} cy={my} r={24} />
          </g>
        </svg>
        <p className="srkey">Yellow is the half the Sun lights. The small white Moons are what you see as each phase starts.</p>
      </div>
    </section>
  )
}
