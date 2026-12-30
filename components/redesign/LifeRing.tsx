import Link from 'next/link'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import { HARD, SATURN, pointAt, type Cycle } from '@/lib/life-cycle'

// The picture for lessons 39 to 41 (owner 12/30, version A of three): a planet goes around through a life and comes home. Each finished lap stays as a ring.
const C = 180, R0 = 140, R1 = 178, RP = 106
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n

export default function LifeRing({ cycle = SATURN }: { cycle?: Cycle }) {
  const { lap, home, color, planet, points, last, per, gap } = cycle, Q = lap / per
  const [age, setAge] = useState(cycle.open ?? lap)
  const now = useRef(age), raf = useRef(0), svg = useRef<SVGSVGElement>(null)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const put = (a: number) => { now.current = a; setAge(a) }
  const go = (to: number) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { put(to); return }
    const from = now.current, t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      put(k === 1 ? to : from + (to - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  // The birth spot sits at the top; the zodiac runs counterclockwise, as on every chart.
  const at = (lon: number, r: number): [number, number] => { const a = (90 + lon - home) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
  const tap = (e: MouseEvent) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (e.clientX - b.left) * z - C, y = C - (e.clientY - b.top) * z
    if (Math.hypot(x, y) < 30) return
    const turn = mod(Math.atan2(y, x) * 180 / Math.PI - 90) / 360, here = Math.floor(now.current / lap)
    // With checkpoints all the way around, a tap goes to the nearest one. With returns only, Jupiter goes where you tapped on this lap.
    if (per === 1) { go(turn < 0.06 || turn > 0.94 ? Math.max(1, Math.min(points.length, Math.round(now.current / lap))) * lap : Math.min(last, (here + turn) * lap)); return }
    const q = Math.round(turn * per) % per
    go(points.map((_, i) => i + 1).filter(i => i % per === q).reduce((m, i) => (Math.abs(i * Q - now.current) < Math.abs(m * Q - now.current) ? i : m), q || per) * Q)
  }

  const i = pointAt(cycle, age), p = i ? points[i - 1] : null, back = !!p && i % per === 0, start = age < 0.4, k = !p ? 'var(--fg)' : back ? color : HARD
  const lon = home + (age / lap) * 360, [hx, hy] = at(home, RP), [x, y] = at(lon, RP), n = Math.floor(age / lap), part = age / lap - n
  const title = p ? p.age : start ? 'Birth' : `Age ${Math.floor(age)}`, where = p ? p.where : start ? 'the starting point' : part < 0.5 ? 'heading away' : 'heading home'
  return (
    <section className="dsky mrsky lfsky" aria-label={`${planet}\u2019s trips around the zodiac through a life`}>
      <p className="dslead">{cycle.lead}</p>
      <div className="mrctl">
        <div className={per === 1 ? 'lfages six' : per === 2 ? 'lfages five' : 'lfages'}>
          {points.slice(0, 8).map((q, j) => <button key={q.short} type="button" aria-pressed={i === j + 1} style={{ ['--k' as string]: (j + 1) % per === 0 ? color : HARD }} onClick={() => go((j + 1) * Q)}>{q.short}<small>{q.kind}</small></button>)}
        </div>
        <div className="dsclock"><b>{title}</b><small>{where}</small></div>
        <div className="dsbar">
          <i className="track" />
          {points.map((q, j) => <i key={j} className="seg" style={{ left: `${f(((j + 1) * Q / last) * 100)}%`, ['--k' as string]: (j + 1) % per === 0 ? color : HARD }} />)}
          <input type="range" min={0} max={last} step={0.5} value={Math.round(age * 2) / 2} aria-label="Age" aria-valuetext={`${title}, ${where}`} onChange={e => { cancelAnimationFrame(raf.current); put(Number(e.target.value)) }} />
        </div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`${title}: ${planet} is ${p ? p.where : where}`}>
          <circle cx={C} cy={C} r={R1} fill="#252C58" /><circle cx={C} cy={C} r={R0} fill="#141935" />
          {SIGN_NAMES.map((name, s) => {
            const [gx, gy] = at(s * 30 + 15, (R0 + R1) / 2)
            return (
              <g key={name}>
                <path d={`M${at(s * 30, R0).join(' ')}L${at(s * 30, R1).join(' ')}`} stroke="#0F1328" strokeWidth={2} />
                <svg x={f(gx - 10.5)} y={f(gy - 10.5)} width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="#A3AACB" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${name.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          <circle cx={C} cy={C} r={RP} fill="none" stroke="#2E3663" strokeWidth={2} />
          {Array.from({ length: n + 1 }, (_, l) => {
            const r = 74 - l * gap, w = l < n ? 1 : part
            if (w < 0.004) return null
            return w > 0.996 ? <circle key={l} cx={C} cy={C} r={r} fill="none" stroke={color} strokeWidth={5} />
              : <path key={l} d={`M${at(home, r).join(' ')}A${r} ${r} 0 ${w > 0.5 ? 1 : 0} 0 ${at(home + w * 360, r).join(' ')}`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
          })}
          {p && !back ? <path d={`M${hx} ${hy}L${x} ${y}`} stroke={HARD} strokeWidth={3.5} strokeDasharray="8 6" /> : null}
          {back ? <circle cx={hx} cy={hy} r={33} fill={color} opacity={0.3} /> : null}
          <circle cx={hx} cy={hy} r={25} fill="#141935" stroke="#EEF0FA" strokeWidth={2.5} strokeDasharray="4 4" />
          <text x={hx} y={hy + 5} textAnchor="middle" fontSize={15} fill="#EEF0FA">Birth</text>
          <circle cx={x} cy={y} r={19} fill={color} />
          <svg x={f(x - 13)} y={f(y - 13)} width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${cycle.icon}`} /></svg>
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: k }}>
        <b>{p ? p.name : start ? 'Where it starts' : `Lap ${n + 1}`}</b>
        <p>{p ? p.text : start ? `The dashed ring marks ${planet}\u2019s spot when you were born. This example starts in ${SIGN_NAMES[Math.floor(home / 30)]}.` : part < 0.5 ? `${planet} is moving away from its birth spot.` : `${planet} is on its way back to its birth spot.`}</p>
      </div>
      {cycle.link ? <p className="lfgo"><Link className="btn" href={cycle.link.href}>{cycle.link.label}</Link><span>{cycle.link.note}</span></p> : null}
    </section>
  )
}
