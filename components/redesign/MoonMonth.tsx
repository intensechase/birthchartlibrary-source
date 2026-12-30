import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { Disc } from '@/components/redesign/Disc'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES, signIcon } from '@/lib/redesign/astro'
import { FRIDA_CHANGE, LAST, MOON_BLOCKS, dateAt, dayOf, moonAt, signOf, sunAt } from '@/lib/moon-month'

// Lesson 11's picture (owner 12/30): drag the Moon through one month. It visits all twelve signs while the Sun moves about one.
// The bar's blocks are the signs, so the two or so days in each show too. The first state, Frida Kahlo's birth, is in the HTML.
const C = 180, RIN = 134, ROUT = 178, RMOON = 104, RSUN = 62
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n: number) => ((x % n) + n) % n
const at = (lon: number, r: number): [number, number] => { const a = (180 + lon) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (i: number) => `M${at(i * 30, ROUT).join(' ')}A${ROUT} ${ROUT} 0 0 0 ${at(i * 30 + 30, ROUT).join(' ')}L${at(i * 30 + 30, RIN).join(' ')}A${RIN} ${RIN} 0 0 1 ${at(i * 30, RIN).join(' ')}Z`
// Drawn in two halves: one arc that nearly closes comes out off center once its ends are rounded.
const trail = (a: number, b: number, r: number) => `M${at(a, r).join(' ')}A${r} ${r} 0 0 0 ${at((a + b) / 2, r).join(' ')}A${r} ${r} 0 0 0 ${at(b, r).join(' ')}`
const pct = (v: number) => `${f(v / LAST * 1000) / 10}%`
const tint = (sign: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[sign]]]
const Mark = ({ id, x, y, size, color }: { id: string; x: number; y: number; size: number; color: string }) => (
  <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${id}`} /></svg>
)

export default function MoonMonth({ lines }: { lines: string[] }) {
  const [v, setV] = useState(0)
  const now = useRef(0)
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
        timer.current = setTimeout(() => { if (!used.current) glide(3.6, () => { timer.current = setTimeout(() => glide(0), 500) }) }, 700)
      }, { threshold: 0.6 })
      seen.observe(el)
    }
    return () => { seen?.disconnect(); el?.removeEventListener('touchmove', hold); clearTimeout(timer.current); cancelAnimationFrame(raf.current) }
  }, [glide])

  // Where a finger is on the ring, as a longitude from 0 to 360, and how far from the middle.
  const spot = (e: { clientX: number; clientY: number }) => {
    const box = svg.current!.getBoundingClientRect(), z = 360 / box.width
    const x = (e.clientX - box.left) * z - C, y = C - (e.clientY - box.top) * z
    return { lon: mod(Math.atan2(y, x) * 180 / Math.PI - 180, 360), r: Math.hypot(x, y) }
  }
  const drag = (e: PointerEvent) => {
    if (!dragging.current || !svg.current) return
    const here = moonAt(now.current), want = here + mod(spot(e).lon - here + 180, 360) - 180
    show(want <= moonAt(0) ? 0 : want >= moonAt(LAST) ? LAST : dayOf(want))
  }
  const drop = () => { dragging.current = false }
  // A tap on a sign sends the Moon to the middle of its stay there; Taurus comes twice, so the nearer one.
  const tap = (e: MouseEvent) => {
    const p = spot(e)
    if (p.r < RIN - 8) return
    const mid = (b: { from: number; to: number }) => (b.from + b.to) / 2, sign = signOf(p.lon)
    const b = MOON_BLOCKS.filter(x => x.sign === sign).sort((x, y) => Math.abs(mid(x) - now.current) - Math.abs(mid(y) - now.current))[0]
    stop(); glide(b.from === 0 ? 0 : mid(b))
  }

  const moon = moonAt(v), sun = sunAt(v), ms = signOf(moon), ss = signOf(sun), days = Math.floor(v + 0.001), mp = at(moon, RMOON), sp = at(sun, RSUN)
  const been = new Set(MOON_BLOCKS.filter(b => b.from <= v).map(b => b.sign))
  return (
    <section className="dsky mrsky mmsky" aria-label="The Moon through the twelve signs in one month" style={{ '--k': tint(ms) } as CSSProperties}>
      <p className="dslead">Slide through one month, starting the day <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link> was born. The Moon visits all twelve signs. The Sun moves about one.</p>
      <div className="mrctl">
        <div className="dsclock">
          <b>{dateAt(v)}</b>
          {v < 0.05 ? <small>the day Frida was born</small> : <button type="button" onClick={() => { stop(); glide(0) }}>Back to the start</button>}
        </div>
        <div className="dsbar">
          {MOON_BLOCKS.map(b => <i key={b.from} className={v >= b.from && (v < b.to || b.to === LAST) ? 'seg on' : 'seg'} style={{ left: pct(b.from), width: `max(3px, calc(${pct(b.to - b.from)} - 2px))`, background: tint(b.sign) }} />)}
          <input
            type="range" min={0} max={LAST} step={0.25} value={v} aria-label="Days after July 6, 1907"
            aria-valuetext={`${dateAt(v)}, Moon in ${SIGN_NAMES[ms]}, Sun in ${SIGN_NAMES[ss]}`}
            onChange={e => { stop(); show(Number(e.target.value)) }}
          />
        </div>
        <div className="mmpair">
          <p><Disc disc={{ color: DISC.MOON, icon: 'moon' }} size={34} iconSize={22} /><span>Moon in<b>{SIGN_NAMES[ms]}</b></span></p>
          <p style={{ '--k': tint(ss) } as CSSProperties}><Disc disc={{ color: DISC.SUN, icon: 'sun' }} size={34} iconSize={22} /><span>Sun in<b>{SIGN_NAMES[ss]}</b></span></p>
        </div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`${dateAt(v)}: the Moon is in ${SIGN_NAMES[ms]} and the Sun is in ${SIGN_NAMES[ss]}`}>
          <circle cx={C} cy={C} r={RIN} fill="#141935" />
          {SIGN_NAMES.map((s, i) => {
            const on = i === ms, [x, y] = at(i * 30 + 15, (RIN + ROUT) / 2)
            return (
              <g key={s}>
                <path d={slice(i)} fill={on || been.has(i) ? tint(i) : '#252C58'} fillOpacity={on ? 1 : been.has(i) ? 0.32 : 1} stroke="#0F1328" strokeWidth={2} />
                <Mark id={s.toLowerCase()} x={x} y={y} size={on ? 28 : 22} color={on ? '#12162E' : been.has(i) ? tint(i) : '#A3AACB'} />
              </g>
            )
          })}
          {v > 0.3 ? <path d={trail(moonAt(0), moon, RMOON)} fill="none" stroke={DISC.MOON} strokeWidth={3} strokeLinecap="round" opacity={0.45} /> : null}
          {v > 3 ? <path d={trail(sunAt(0), sun, RSUN)} fill="none" stroke={DISC.SUN} strokeWidth={3} strokeLinecap="round" opacity={0.6} /> : null}
          <circle cx={C} cy={C} r={17} fill="#2E3663" /><text x={C} y={C + 5} textAnchor="middle" fontSize={15} fill="#E6E9F5">You</text>
          <circle cx={sp[0]} cy={sp[1]} r={16} fill={DISC.SUN} /><Mark id="sun" x={sp[0]} y={sp[1]} size={21} color="#12162E" />
          <g
            className="dssun" onClick={e => e.stopPropagation()} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}
            onPointerDown={e => { stop(); dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId) }}
          >
            <circle cx={mp[0]} cy={mp[1]} r={32} fill="transparent" />
            <circle cx={mp[0]} cy={mp[1]} r={17} fill={DISC.MOON} /><Mark id="moon" x={mp[0]} y={mp[1]} size={22} color="#12162E" />
            <circle className="aw-ring" cx={mp[0]} cy={mp[1]} r={24} />
          </g>
        </svg>
      </div>
      <div className="dsside srcap" aria-live="polite">
        <small>{v >= LAST - 0.05 ? 'All the way around, back where it started' : days === 0 ? 'Frida\u2019s Moon sign' : 'The Moon sign of someone born at this moment'}</small>
        <p>{lines[ms]}</p>
      </div>
    </section>
  )
}

// A still for "Finding yours": the day Frida was born, midnight to midnight. The Moon changed signs 34 minutes after her birth.
export function MoonDayBar() {
  const edge = `${f(FRIDA_CHANGE / 14.4)}%`
  return (
    <figure className="mmday">
      <figcaption>Frida Kahlo was born on one of those days. Her Moon is in Taurus, by 34 minutes.</figcaption>
      <div className="mmdbar">
        {[['Taurus', edge], ['Gemini', 'auto']].map(([s, w]) => (
          <span key={s} style={{ '--k': GROUP_COLOR[ELEMENT_OF[s]], width: w, flex: w === 'auto' ? 1 : 'none' } as CSSProperties}><Icon name={signIcon(s)} size={26} />{s}</span>
        ))}
        <i style={{ left: `${f(510 / 14.4)}%` }} />
      </div>
      <div className="mmdkey"><span style={{ width: `${f(510 / 14.4)}%` }}><b>8:30 a.m.</b> Frida</span><span><b>9:04 a.m.</b> Moon enters Gemini</span></div>
    </figure>
  )
}
