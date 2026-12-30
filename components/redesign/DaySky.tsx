import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Link from 'next/link'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { BORN, BORN_SIGNS, LAST, RISING_BLOCKS, clockAt, signAt, skyAt } from '@/lib/day-sky'

// The Big Three lesson's picture (owner 12/29: version B of three). Drag through the day Frida Kahlo was born: the Sun
// keeps its sign, the Moon changes once, the rising sign changes about every two hours. The bar's blocks are the rising
// signs. The first state (her birth time) is in the page's HTML, so it reads without a script.
const CX = 180, CY = 164, R = 140, DOME = 118
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n: number) => ((x % n) + n) % n
const color = (sign: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[sign]]]
const at = (lon: number, asc: number, r: number): [number, number] => {
  const a = (180 + lon - asc) * Math.PI / 180
  return [f(CX + r * Math.cos(a)), f(CY - r * Math.sin(a))]
}
const NIGHT = [26, 32, 72], NOON = [58, 71, 143]
const STARS = Array.from({ length: 46 }, (_, i) => {
  const a = ((i * 47 + 11) % 180) * Math.PI / 180, r = 24 + (i * 61) % 90
  return [f(CX - r * Math.cos(a)), f(CY - r * Math.sin(a)), i % 5 ? 0.8 : 1.3, f(0.35 + (i % 4) * 0.15)]
})
const ROLES = [['Sun', 'Who you\u2019re aiming to be'], ['Moon', 'What you need'], ['Rising', 'How you come across']]
const HOURS: [number, string][] = [[0, 'midnight'], [12, '6 a.m.'], [24, 'noon'], [36, '6 p.m.']]
const pct = (v: number) => `${f(v / LAST * 1000) / 10}%`

function Glyph({ id, x, y, size, stroke, width = 2.2, opacity }: { id: string; x: number; y: number; size: number; stroke: string; width?: number; opacity?: number }) {
  return (
    <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} opacity={opacity} strokeLinecap="round" strokeLinejoin="round">
      <use href={`/icons.svg?v=2#${id}`} />
    </svg>
  )
}
function Coin({ p, fill, id }: { p: [number, number]; fill: string; id: string }) {
  return (
    <>
      <circle cx={p[0]} cy={p[1]} r={24} fill={fill} opacity={0.16} />
      <circle cx={p[0]} cy={p[1]} r={17} fill={fill} />
      <Glyph id={id} x={p[0]} y={p[1]} size={21} stroke="#12162E" />
    </>
  )
}

export default function DaySky() {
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
    const hold = (e: TouchEvent) => { if (dragging.current && e.cancelable) e.preventDefault() }   // the page stays still under the finger
    el?.addEventListener('touchmove', hold, { passive: false })
    let seen: IntersectionObserver | undefined
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      seen = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return
        seen?.disconnect()
        timer.current = setTimeout(() => { if (!used.current) glide(19.6, () => { timer.current = setTimeout(() => glide(BORN), 500) }) }, 700)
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
    const want = Math.atan2(CY - (e.clientY - box.top) * z, (e.clientX - box.left) * z - CX) * 180 / Math.PI
    let best = now.current, gap = Infinity
    for (let x = Math.max(0, now.current - 12); x <= Math.min(LAST, now.current + 12); x += 0.05) {
      const [s, , a] = skyAt(x), g = Math.abs(mod(180 + s - a - want + 180, 360) - 180)
      if (g < gap) { gap = g; best = x }
    }
    show(best)
  }
  const drop = () => { dragging.current = false }

  const [sun, moon, asc] = skyAt(v)
  const signs = [sun, moon, asc].map(signAt), rising = signs[2]
  const sp = at(sun, asc, 84), mp = at(moon, asc, 84)
  const light = Math.max(0, Math.min(1, ((CY - sp[1]) / 84 + 0.12) * 1.6))
  const home = Math.abs(v - BORN) < 0.09
  const newMoon = signs[1] !== BORN_SIGNS[1], newRising = rising !== BORN_SIGNS[2]
  const said = home ? '8:30 a.m. is when she was born. Each block on the bar is a different rising sign.'
    : newMoon && newRising ? 'New Moon sign, new rising sign. Only the Sun stayed the same.'
      : newRising ? 'New rising sign. The Sun and Moon haven\u2019t changed.'
        : newMoon ? 'The Moon has changed signs. The Sun and rising sign haven\u2019t.' : 'Still the same three signs she had.'
  const stars = useMemo(() => STARS.map((s, i) => <circle key={i} cx={s[0]} cy={s[1]} r={s[2]} opacity={s[3]} />), [])

  return (
    <section className="dsky" aria-label="The Big Three through one day">
      <p className="dslead">Your Sun, Moon, and rising sign. Drag the Sun through the day <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link> was born, and watch which ones change.</p>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 330" role="img" aria-label={`The sky over Coyoacan at ${clockAt(v)}: ${SIGN_NAMES[rising]} rising`} fontFamily="inherit">
          <circle cx={CX} cy={CY} r={DOME} fill="#141938" />
          <path d={`M${CX - DOME} ${CY}A${DOME} ${DOME} 0 0 1 ${CX + DOME} ${CY}Z`} fill={`rgb(${NIGHT.map((n, i) => Math.round(n + (NOON[i] - n) * light)).join(' ')})`} />
          <g fill="#C3CBFF" opacity={f(1 - light * 0.85)}>{stars}</g>
          {SIGN_NAMES.map((s, i) => {
            const p = at(i * 30 + 15, asc, R - 9), a = at(i * 30, asc, R + 2), b = at(i * 30, asc, R - 19), on = i === rising
            return (
              <g key={s}>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#2E3663" />
                <Glyph id={s.toLowerCase()} x={p[0]} y={p[1]} size={on ? 22 : 16} stroke={color(i)} width={on ? 2.8 : 2} opacity={on ? 1 : 0.4} />
              </g>
            )
          })}
          <line x1={4} y1={CY} x2={356} y2={CY} stroke="#9AA8FF" strokeWidth={1.5} />
          <circle cx={CX - R + 9} cy={CY} r={5} fill={color(rising)} />
          <text x={74} y={CY + 24} fill={color(rising)} fontSize={15} fontWeight={700}>{SIGN_NAMES[rising]} rising</text>
          <g opacity={mp[1] <= CY ? 1 : 0.45}><Coin p={mp} fill={DISC.MOON} id="moon" /></g>
          <g
            className="dssun" opacity={sp[1] <= CY ? 1 : 0.55} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}
            onPointerDown={e => { stop(); dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId) }}
          >
            <circle cx={sp[0]} cy={sp[1]} r={34} fill="transparent" />
            <Coin p={sp} fill={DISC.SUN} id="sun" />
            <circle className="aw-ring" cx={sp[0]} cy={sp[1]} r={25} />
          </g>
        </svg>
      </div>
      <div className="dsside">
        <div className="dstiles">
          {ROLES.map(([role, mean], i) => (
            <div key={role} className={signs[i] !== BORN_SIGNS[i] ? 'dstile new' : 'dstile'} style={{ ['--k' as string]: color(signs[i]) } as CSSProperties}>
              <small className="role">{role}</small><b>{SIGN_NAMES[signs[i]]}</b><small>{mean}</small>
            </div>
          ))}
        </div>
        <div className="dsclock">
          <b>{clockAt(v)}</b>
          {home ? null : <button type="button" onClick={() => { stop(); glide(BORN) }}>Back to her birth time</button>}
        </div>
        <div className="dsbar">
          {RISING_BLOCKS.map(b => <i key={b.from} className={v >= b.from && (v < b.to || b.to === LAST) ? 'seg on' : 'seg'} style={{ left: pct(b.from), width: `calc(${pct(b.to - b.from)} - 2px)`, background: color(b.sign) }} />)}
          <i className="born" style={{ left: pct(BORN) }} />
          <input
            type="range" min={0} max={LAST} step={1 / 6} value={v} aria-label="Time of day on July 6, 1907"
            aria-valuetext={`${clockAt(v)}, ${SIGN_NAMES[signs[0]]} Sun, ${SIGN_NAMES[signs[1]]} Moon, ${SIGN_NAMES[rising]} rising`}
            onChange={e => { stop(); show(Number(e.target.value)) }}
          />
        </div>
        <div className="dshours" aria-hidden="true">{HOURS.map(([x, t]) => <span key={t} style={{ left: pct(x) }}>{t}</span>)}</div>
        <p className="dssay" aria-live="polite">{said}</p>
        <Link className="btn" href="/birth-chart?ref=big-three-lesson">See your own Big Three</Link>
      </div>
    </section>
  )
}
