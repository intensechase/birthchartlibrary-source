import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import { FIRST, LAST, MONTHS, NORTH, SOUTH, START, TOWARD, monthIn, nextStay, nodeMonth } from '@/lib/north-node'

// Lesson 26's picture (owner 12/30, version B of three): pick a birth month, see the two nodes in opposite signs. They always turn backward.
const C = 180, R0 = 136, R1 = 178, RN = 104, MAX = LAST * 12 + 11
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
const at = (lon: number, r: number): [number, number] => { const a = (180 + lon) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (a: number) => `M${at(a, R1).join(' ')}A${R1} ${R1} 0 0 0 ${at(a + 30, R1).join(' ')}L${at(a + 30, R0).join(' ')}A${R0} ${R0} 0 0 1 ${at(a, R0).join(' ')}Z`
const names = (s: number[]) => s.map(i => SIGN_NAMES[i]).join(' or ')
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => LAST - i)

function Mark({ x, y, r, south }: { x: number; y: number; r: number; south?: boolean }) {
  const s = f(r * 1.35)
  return (
    <g transform={`translate(${x} ${y})${south ? ' rotate(180)' : ''}`}>
      <circle r={r} fill={south ? SOUTH : NORTH} />
      <svg x={-s / 2} y={-s / 2} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href="/icons.svg?v=2#north-node" /></svg>
    </g>
  )
}

export default function NodeFinder() {
  const [month, setMonth] = useState(START)
  const [turn, setTurn] = useState({ lon: nodeMonth(START).lon, from: nodeMonth(START).lon })
  const now = useRef(turn.lon)
  const raf = useRef(0)
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const go = (to: number) => {
    const m = Math.min(MAX, Math.max(FIRST * 12, to)), end = nodeMonth(m).lon, from = now.current, t0 = performance.now()
    cancelAnimationFrame(raf.current)
    setMonth(m)
    const put = (lon: number) => { now.current = lon; setTurn({ lon, from }) }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { put(end); return }
    // Many laps would only blur, so a long jump turns at most once around.
    const start = end + Math.sign(from - end) * Math.min(Math.abs(from - end), mod(Math.abs(from - end)) || 360)
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      put(k === 1 ? end : start + (end - start) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  const tap = (e: MouseEvent) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (e.clientX - b.left) * z - C, y = C - (e.clientY - b.top) * z
    if (Math.hypot(x, y) < R0 - 8) return
    go(monthIn(Math.floor(mod(Math.atan2(y, x) * 180 / Math.PI - 180) / 30), month))
  }

  const next = nextStay(month), { north, south, note, from, to } = nodeMonth(month), n = at(turn.lon, RN), s = at(turn.lon + 180, RN)
  const back = turn.from - turn.lon, trail = back > 20 && back < 330, tip = turn.lon + 13
  return (
    <section data-birth className="dsky mrsky nnsky" aria-label="Find your North Node and South Node">
      <p className="dslead">Pick the month you were born to see your two nodes. They&rsquo;re always in opposite signs.</p>
      <div className="mrctl">
        <div className="nnpick">
          <select aria-label="Birth month" value={month % 12} onChange={e => go(Math.floor(month / 12) * 12 + Number(e.target.value))}>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
          <select aria-label="Birth year" value={Math.floor(month / 12)} onChange={e => go(Number(e.target.value) * 12 + month % 12)}>{YEARS.map(y => <option key={y}>{y}</option>)}</select>
        </div>
        <div className="mmpair">
          {([['North Node', north, NORTH, 'Room to develop'], ['South Node', south, SOUTH, 'What comes easily']] as const).map(([w, signs, k, means]) => (
            <p key={w} style={{ ['--k' as string]: k }}><svg width={34} height={34} viewBox="-17 -17 34 34" aria-hidden="true"><Mark x={0} y={0} r={17} south={w === 'South Node'} /></svg><span>{w}<b className={signs.length > 1 ? 'two' : undefined}>{names(signs)}</b><small>{means}</small></span></p>
          ))}
        </div>
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`${MONTHS[month % 12]} ${Math.floor(month / 12)}: North Node in ${names(north)}, South Node in ${names(south)}`}>
          <circle cx={C} cy={C} r={R0} fill="#141935" />
          {SIGN_NAMES.map((name, i) => {
            const k = north.includes(i) ? NORTH : south.includes(i) ? SOUTH : '', [x, y] = at(i * 30 + 15, (R0 + R1) / 2), z = k ? 26 : 21
            return (
              <g key={name}>
                <path d={slice(i * 30)} fill={k || '#252C58'} stroke="#0F1328" strokeWidth={2} />
                <svg x={f(x - z / 2)} y={f(y - z / 2)} width={z} height={z} viewBox="0 0 24 24" fill="none" stroke={k ? '#12162E' : '#A3AACB'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${name.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          {trail ? (
            <g fill="none" stroke={NORTH} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${at(tip, 76).join(' ')}A76 76 0 ${back - 13 > 180 ? 1 : 0} 0 ${at(turn.from, 76).join(' ')}`} opacity={0.7} />
              <path d={`M${at(tip + 8, 69).join(' ')}L${at(tip, 76).join(' ')}L${at(tip + 8, 83).join(' ')}`} />
            </g>
          ) : null}
          <path d={`M${n.join(' ')}L${s.join(' ')}`} stroke="#7F89C4" strokeWidth={2.5} />
          <Mark x={n[0]} y={n[1]} r={20} />
          <Mark x={s[0]} y={s[1]} r={20} south />
        </svg>
        <div className="mrnow nnlater"><button type="button" disabled={next === null} onClick={() => { if (next !== null) go(next) }}>Watch them move back a sign</button></div>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: 'var(--fg)' }}>
        <b>{note ? 'The nodes changed signs this month' : `From ${SIGN_NAMES[south[0]]} toward ${SIGN_NAMES[north[0]]}`}</b>
        <p>{note || TOWARD[north[0]]}</p>
        {note || !from ? null : <small>North Node in {SIGN_NAMES[north[0]]} from {from} to {to}</small>}
      </div>
    </section>
  )
}
