import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { Disc } from '@/components/redesign/Disc'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES, signIcon } from '@/lib/redesign/astro'
import { DAYS, FRIDA_DAY, GAP, KEEPS, bothSigns, dateOf, dayAt } from '@/lib/two-zodiacs'

// Lesson 30's picture (owner 12/30, version A of three): slide to your birthday and read your Sun sign in both zodiacs. The outer ring
// is fixed to the seasons, the inner one to the stars, 24 degrees behind. Bright stretches on the bar are birthdays that keep their sign.
const C = 180, IN = [98, 134], OUT = [142, 178], RSUN = 62
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
const at = (lon: number, r: number): [number, number] => { const a = (180 + lon) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (a: number, [r, R]: number[]) => `M${at(a, R).join(' ')}A${R} ${R} 0 0 0 ${at(a + 30, R).join(' ')}L${at(a + 30, r).join(' ')}A${r} ${r} 0 0 1 ${at(a, r).join(' ')}Z`
const tint = (i: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[i]]]
const pct = (d: number) => `${f(d / (DAYS + 1) * 100)}%`

function Ring({ off, band, lit }: { off: number; band: number[]; lit: number }) {
  return (
    <>
      {SIGN_NAMES.map((s, i) => {
        const on = i === lit, a = i * 30 + off, [x, y] = at(a + 15, (band[0] + band[1]) / 2), size = on ? 26 : 20
        return (
          <g key={s}>
            <path d={slice(a, band)} fill={on ? tint(i) : '#252C58'} stroke="#0F1328" strokeWidth={2} />
            <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={on ? '#12162E' : '#A3AACB'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${s.toLowerCase()}`} /></svg>
          </g>
        )
      })}
    </>
  )
}

export default function TwoZodiacs() {
  const [day, setDay] = useState(FRIDA_DAY)
  const now = useRef(FRIDA_DAY)
  const raf = useRef(0)
  const dragging = useRef(false)
  const svg = useRef<SVGSVGElement>(null)
  const show = useCallback((d: number) => { now.current = d; setDay(d) }, [])
  const jump = (d: number) => { cancelAnimationFrame(raf.current); show(mod(Math.round(d), DAYS + 1)) }
  const glide = (to: number) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const n = DAYS + 1, from = now.current, way = mod(to - from + n / 2, n) - n / 2, t0 = performance.now()   // the short way around the year
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(k === 1 ? to : mod(Math.round(from + way * (1 - Math.pow(1 - k, 3))), n))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  useEffect(() => {
    const el = svg.current, hold = (e: TouchEvent) => { if (dragging.current && e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', hold, { passive: false })
    return () => { el?.removeEventListener('touchmove', hold); cancelAnimationFrame(raf.current) }
  }, [])
  const spot = (e: { clientX: number; clientY: number }) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (e.clientX - b.left) * z - C, y = C - (e.clientY - b.top) * z
    return { lon: mod(Math.atan2(y, x) * 180 / Math.PI - 180), r: Math.hypot(x, y) }
  }
  // A tap on either ring sends the Sun to the middle of that sign.
  const tap = (e: MouseEvent) => {
    const { lon, r } = spot(e)
    if (r < IN[0] - 8) return
    const off = r < 138 ? GAP : 0
    glide(dayAt(Math.floor(mod(lon - off) / 30) * 30 + 15 + off))
  }
  const drop = () => { dragging.current = false }

  const { lon, degree, tropical, sidereal, same, close } = bothSigns(day), a = SIGN_NAMES[tropical], b = SIGN_NAMES[sidereal]
  const sun = at(lon, RSUN), from = at(lon, RSUN + 18), to = at(lon, IN[0] - 2), dot = at(lon, 138)
  return (
    <section className="dsky mrsky tzsky" aria-label="Your Sun sign in both zodiacs" style={{ '--k': tint(tropical) } as CSSProperties}>
      <p className="dslead">Is your sign different in the other zodiac? Slide to your birthday.</p>
      <div className="mrctl">
        <div className="dsclock"><b>{dateOf(day)}</b>{day === FRIDA_DAY ? <small>Frida Kahlo&rsquo;s birthday</small> : null}</div>
        <div className="orctl">
          <button type="button" aria-label="One day earlier" onClick={() => jump(day - 1)}>&minus;</button>
          <div className="dsbar">
            <i className="track" />
            {KEEPS.map(k => <i key={k.from} className="seg" style={{ left: pct(k.from), width: pct(k.to - k.from + 1) }} />)}
            <input data-birth type="range" min={0} max={DAYS} step={1} value={day} aria-label="Birthday" aria-valuetext={`${dateOf(day)}: tropical ${a}, sidereal ${b}`} onChange={e => jump(Number(e.target.value))} />
          </div>
          <button type="button" aria-label="One day later" onClick={() => jump(day + 1)}>+</button>
        </div>
        <p className="tzkey">Bright stretches: birthdays that keep their sign.</p>
        <div className="mmpair">
          {([['Tropical', tropical, a], ['Sidereal', sidereal, b]] as const).map(([z, i, s]) => (
            <p key={z} style={{ '--k': tint(i) } as CSSProperties}><Disc disc={{ color: tint(i), icon: signIcon(s) }} size={34} iconSize={22} /><span>{z}<b>{s}</b></span></p>
          ))}
        </div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`${dateOf(day)}: the Sun is in ${a} on the outer ring and ${b} on the inner ring`}>
          <circle cx={C} cy={C} r={IN[0]} fill="#141935" />
          <Ring off={0} band={OUT} lit={tropical} />
          <Ring off={GAP} band={IN} lit={sidereal} />
          <path d={`M${from.join(' ')}L${to.join(' ')}`} stroke={DISC.SUN} strokeWidth={3} strokeLinecap="round" />
          <circle cx={dot[0]} cy={dot[1]} r={5} fill={DISC.SUN} stroke="#0F1328" strokeWidth={2} />
          <g
            className="dssun" onClick={e => e.stopPropagation()} onPointerUp={drop} onPointerCancel={drop}
            onPointerMove={e => { if (dragging.current) jump(dayAt(spot(e).lon)) }}
            onPointerDown={(e: PointerEvent<SVGGElement>) => { cancelAnimationFrame(raf.current); dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId) }}
          >
            <circle cx={sun[0]} cy={sun[1]} r={32} fill="transparent" />
            <circle cx={sun[0]} cy={sun[1]} r={17} fill={DISC.SUN} />
            <svg x={f(sun[0] - 11)} y={f(sun[1] - 11)} width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href="/icons.svg?v=2#sun" /></svg>
            <circle className="aw-ring" cx={sun[0]} cy={sun[1]} r={24} />
          </g>
        </svg>
        <p className="srkey">Outer ring: tropical, set by the seasons. Inner ring: sidereal, set by the stars.</p>
      </div>
      <div className="dsside srcap" aria-live="polite">
        <b>{same ? 'Same sign both ways' : 'One sign back'}</b>
        <p>{same
          ? `The Sun is at about ${degree}\u00b0 ${a}. Take away about 24\u00b0 and it\u2019s still ${a}.`
          : `The Sun is at about ${degree}\u00b0 ${a}. Take away about 24\u00b0 and it lands in ${b}.`}</p>
        {close ? <p>Close to a line: your birth year and time can change this.</p> : null}
      </div>
    </section>
  )
}
