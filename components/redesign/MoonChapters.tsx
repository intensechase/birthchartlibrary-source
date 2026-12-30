import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { DISC, SIGN_NAMES } from '@/lib/redesign/astro'
import { HOME, LAST, LINES, OPEN, RETURNS, ageAt, chapterAt, lonAt, span, tint } from '@/lib/progressed-moon'

// Lesson 43's picture (owner 12/30, "show me your vision", version A of three): the progressed Moon goes around through a life,
// and the sign it is in lights up. Same ring as LifeRing, but the Moon's real pace is uneven, so its place comes from a table.
const C = 180, R0 = 140, R1 = 178, RP = 106, MOON = DISC.MOON
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
const at = (lon: number, r: number): [number, number] => { const a = (90 + lon - HOME) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (s: number) => `M${at(s * 30, R1).join(' ')}A${R1} ${R1} 0 0 0 ${at(s * 30 + 30, R1).join(' ')}L${at(s * 30 + 30, R0).join(' ')}A${R0} ${R0} 0 0 1 ${at(s * 30, R0).join(' ')}Z`
const STOPS = [{ age: 0, short: 'Birth', kind: 'start' }, ...RETURNS.map(age => ({ age, short: `${Math.round(age)}`, kind: 'return' }))]
const NTH = ['', 'First', 'Second', 'Third']

export default function MoonChapters() {
  const [age, setAge] = useState(OPEN)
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
  // A tap goes to that place on this trip; on the birth spot it goes to the nearest return.
  const tap = (e: MouseEvent) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (e.clientX - b.left) * z - C, y = C - (e.clientY - b.top) * z
    if (Math.hypot(x, y) < 30) return
    const turn = mod(Math.atan2(y, x) * 180 / Math.PI - 90)
    if (Math.hypot(x, y - RP) < 30) { go(RETURNS.reduce((m, r) => (Math.abs(r - now.current) < Math.abs(m - now.current) ? r : m))); return }
    go(Math.min(LAST, ageAt(HOME + turn + 360 * Math.floor((lonAt(now.current) - HOME + 0.01) / 360))))
  }

  const stop = STOPS.findIndex(s => Math.abs(s.age - age) < 0.2), back = stop > 0, ch = chapterAt(age), sign = SIGN_NAMES[ch.sign], k = tint(ch.sign)
  const lon = lonAt(age), [hx, hy] = at(HOME, RP), [x, y] = at(lon, RP), laps = Math.max(0, (lon - HOME) / 360), n = Math.floor(laps + 0.002)
  const title = stop === 0 ? 'Birth' : back ? `About age ${STOPS[stop].short}` : `Age ${Math.floor(age + 0.001)}`, where = back ? 'back where it started' : `Moon in ${sign}`
  return (
    <section className="dsky mrsky lfsky" aria-label="The progressed Moon through a life, sign by sign">
      <p className="dslead">Each day after birth stands for a year, so the progressed Moon takes about two and a half years to cross a sign. Slide through the life of someone born June 5, 1995.</p>
      <div className="mrctl">
        <div className="lfages">{STOPS.map((s, i) => <button key={s.short} type="button" aria-pressed={i === stop} style={{ ['--k' as string]: MOON }} onClick={() => go(s.age)}>{s.short}<small>{s.kind}</small></button>)}</div>
        <div className="dsclock"><b>{title}</b><small>{where}</small></div>
        <div className="dsbar">
          <i className="track" />
          {RETURNS.map(r => <i key={r} className="seg" style={{ left: `${f(r / LAST * 100)}%`, ['--k' as string]: MOON }} />)}
          <input type="range" min={0} max={LAST} step={0.25} value={Math.round(age * 4) / 4} aria-label="Age" aria-valuetext={`${title}, ${where}`} onChange={e => { cancelAnimationFrame(raf.current); put(Number(e.target.value)) }} />
        </div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`${title}: the progressed Moon is in ${sign}`}>
          <circle cx={C} cy={C} r={R1} fill="#252C58" /><circle cx={C} cy={C} r={R0} fill="#141935" />
          <path d={slice(ch.sign)} fill={k} />
          {SIGN_NAMES.map((name, s) => {
            const [gx, gy] = at(s * 30 + 15, (R0 + R1) / 2), z = s === ch.sign ? 25 : 21
            return (
              <g key={name}>
                <path d={`M${at(s * 30, R0).join(' ')}L${at(s * 30, R1).join(' ')}`} stroke="#0F1328" strokeWidth={2} />
                <svg x={f(gx - z / 2)} y={f(gy - z / 2)} width={z} height={z} viewBox="0 0 24 24" fill="none" stroke={s === ch.sign ? '#12162E' : '#A3AACB'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${name.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          <circle cx={C} cy={C} r={RP} fill="none" stroke="#2E3663" strokeWidth={2} />
          {Array.from({ length: n + 1 }, (_, l) => {
            const r = 74 - l * 11, w = Math.min(1, laps - l)
            if (w < 0.004) return null
            return w > 0.996 ? <circle key={l} cx={C} cy={C} r={r} fill="none" stroke={MOON} strokeWidth={5} />
              : <path key={l} d={`M${at(HOME, r).join(' ')}A${r} ${r} 0 ${w > 0.5 ? 1 : 0} 0 ${at(HOME + w * 360, r).join(' ')}`} fill="none" stroke={MOON} strokeWidth={5} strokeLinecap="round" />
          })}
          {back ? <circle cx={hx} cy={hy} r={33} fill={MOON} opacity={0.3} /> : null}
          <circle cx={hx} cy={hy} r={25} fill="#141935" stroke="#EEF0FA" strokeWidth={2.5} strokeDasharray="4 4" />
          <text x={hx} y={hy + 5} textAnchor="middle" fontSize={15} fill="#EEF0FA">Birth</text>
          <circle cx={x} cy={y} r={19} fill={MOON} />
          <svg x={f(x - 13)} y={f(y - 13)} width={26} height={26} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href="/icons.svg?v=2#moon" /></svg>
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: back ? MOON : k }}>
        <b>{back ? `${NTH[stop]} return` : `The ${sign} chapter`}</b>
        <p>{back ? `The progressed Moon is back where the Moon was at birth, in ${sign}.` : `${span(ch)}. ${LINES[ch.sign]}`}</p>
      </div>
    </section>
  )
}
