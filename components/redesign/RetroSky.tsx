import { useCallback, useEffect, useRef, useState } from 'react'
import { DISC, SIGN_NAMES } from '@/lib/redesign/astro'
import { DAY, FIRST, RETROS, facing, isRetro, longDay, mercuryAt, monthYear, nextRetro, past, place, shortDay, sunAt, yearFrom, type Seen } from '@/lib/mercury-sky'

// Lesson 38's picture (owner 12/30: version A with the year bar). We're at the bottom, looking past Mercury to the signs;
// the bar is the next twelve months with the retrogrades marked, and picking one zooms the bar in to those weeks.
// The Earth stays put so that the line of sight ends at the right degree. The first state is in the page's HTML.
const CX = 180, CY = 318, W = 33, OUT = 298, IN = 254, AU = 138, PAD = 21 * DAY
const f = (n: number) => Math.round(n * 10) / 10
const at = (deg: number, r: number): [number, number] => { const a = (90 + deg) * Math.PI / 180; return [f(CX + r * Math.cos(a)), f(CY - r * Math.sin(a))] }
const arc = (a: number, b: number, r: number) => `M${at(a, r).join(' ')}A${r} ${r} 0 0 0 ${at(b, r).join(' ')}`
const START = (FIRST.from + FIRST.to) / 2

function Glyph({ id, x, y, size, stroke }: { id: string; x: number; y: number; size: number; stroke: string }) {
  return (
    <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <use href={`/icons.svg?v=2#${id}`} />
    </svg>
  )
}
const Coin = ({ p, r, fill, id }: { p: [number, number]; r: number; fill: string; id: string }) => (
  <g><circle cx={p[0]} cy={p[1]} r={r} fill={fill} /><Glyph id={id} x={p[0]} y={p[1]} size={r * 1.3} stroke="#12162E" /></g>
)

function words(t: number): [string, string] {
  const near = RETROS.find(x => Math.abs(t - x.from) < 0.6 * DAY || Math.abs(t - x.to) < 0.6 * DAY)
  if (near) return Math.abs(t - near.from) < DAY
    ? ['Mercury stands still', `It has reached ${place(near.start)}. From here it slides back.`]
    : ['Mercury stands still', `It has slid back to ${place(near.end)}. From here it moves forward.`]
  const now = RETROS.find(x => t >= x.from && t < x.to), lon = place(mercuryAt(t).lon)
  if (now) return ['Retrograde', `Mercury is passing between us and the Sun, so it seems to slide back. It\u2019s at ${lon}, and turns forward on ${longDay(now.to)}.`]
  const next = nextRetro(t)
  return ['Moving forward', `Mercury is at ${lon}.${next ? ` It next turns retrograde on ${longDay(next.from)}.` : ''}`]
}

export default function RetroSky() {
  const [t, setT] = useState(START)
  const [today, setToday] = useState<number | null>(null)
  const [pick, setPick] = useState<number | null>(null)
  const now = useRef(START)
  const raf = useRef(0)
  const show = useCallback((x: number) => { now.current = x; setT(x) }, [])
  useEffect(() => {
    const d = Date.now(), [a, b] = yearFrom(d)
    if (d >= a && d < b) { setToday(d); show(d) }
    return () => cancelAnimationFrame(raf.current)
  }, [show])

  const glide = (to: number, ms = 650, then?: () => void) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const from = now.current, t0 = performance.now()
    const step = (n: number) => {
      const k = Math.min(1, Math.max(0, (n - t0) / ms))
      show(from + (to - from) * (then ? k : 1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
      else then?.()
    }
    raf.current = requestAnimationFrame(step)
  }

  const year = yearFrom(today ?? START)
  const shown = RETROS.map((x, i) => ({ ...x, i })).filter(x => x.to > year[0] && x.from < year[1])
  const [lo, hi] = pick === null ? year : [RETROS[pick].from - PAD, RETROS[pick].to + PAD]
  const pct = (x: number) => Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100))
  // Pick one: the bar zooms in, and Mercury slides back once from the day it turns.
  const choose = (i: number) => {
    if (i === pick) { setPick(null); return }
    const x = RETROS[i], reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setPick(i)
    show(reduce ? (x.from + x.to) / 2 : x.from)
    if (!reduce) glide(x.to, 1800)
  }
  const back = () => { setPick(null); if (today) glide(today) }

  const face = facing(t), sun = sunAt(t), me = mercuryAt(t), dir = past(me.lon, face)
  const spot = (s: Seen) => at(past(s.lon, face), s.far * AU)
  const orbit = Array.from({ length: 45 }, (_, i) => spot(mercuryAt(t, t + i * 2 * DAY)).join(' ')).join('L')
  const near = RETROS.reduce((a, b) => Math.abs((b.from + b.to) / 2 - t) < Math.abs((a.from + a.to) / 2 - t) ? b : a)
  const from = Math.max(-W, past(near.end, face)), to = Math.min(W, past(near.start, face))
  const end = at(dir, IN - 9), [head, said] = words(t), home = today !== null && Math.abs(t - today) < DAY / 2
  const coins = [<Coin key="sun" p={spot(sun)} r={18} fill={DISC.SUN} id="sun" />, <Coin key="me" p={spot(me)} r={14} fill={DISC.MERCURY} id="mercury" />]

  return (
    <section className="dsky mrsky" aria-label="Mercury retrograde, seen from Earth">
      <p className="dslead">Mercury never turns around, but where we see it does. Drag the date, or tap a retrograde.</p>
      <div className="mrctl" style={{ ['--k' as string]: isRetro(t) ? '#C3CBFF' : DISC.MERCURY }}>
        <div className="mrnow">
          <p><small>{home ? `Today, ${longDay(t)}` : longDay(t)}</small><b>{head}</b></p>
          {home || today === null ? null : <button type="button" onClick={back}>Back to today</button>}
        </div>
        <div className="dsbar">
          <i className="track" />
          {shown.map(x => pct(x.to) > 0 && pct(x.from) < 100 ? <i key={x.i} className="seg on" style={{ left: `${f(pct(x.from))}%`, width: `${f(pct(x.to) - pct(x.from))}%` }} /> : null)}
          <input
            type="range" min={lo} max={hi} step={DAY / 4} value={t} aria-label="Date" aria-valuetext={`${longDay(t)}: ${head}, ${place(me.lon)}`}
            onChange={e => { cancelAnimationFrame(raf.current); show(Number(e.target.value)) }}
          />
        </div>
        <div className="mrends"><span>{pick === null ? monthYear(lo) : shortDay(lo)}</span><span>{pick === null ? monthYear(hi - DAY) : shortDay(hi)}</span></div>
        <div className="srrow" role="group" aria-label="Retrogrades">
          {shown.map(x => <button key={x.i} type="button" aria-pressed={x.i === pick} onClick={() => choose(x.i)}>{shortDay(x.from)}<small>to {shortDay(x.to)}</small></button>)}
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 336" role="img" fontFamily="inherit" aria-label={`${longDay(t)}: from Earth, Mercury is seen at ${place(me.lon)}`}>
          {SIGN_NAMES.map((s, i) => {
            const o = past(i * 30 + 15, face), a = Math.max(-W, o - 15), b = Math.min(W, o + 15)
            if (b - a < 0.2) return null
            const m = at((a + b) / 2, (OUT + IN) / 2)
            return (
              <g key={s}>
                <path d={`${arc(a, b, OUT)}L${at(b, IN).join(' ')}A${IN} ${IN} 0 0 1 ${at(a, IN).join(' ')}Z`} fill="#1C2245" stroke="#2E3663" />
                {b - a > 21 ? <text x={m[0]} y={m[1] + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="#C3CBFF" transform={`rotate(${f(-(a + b) / 2)} ${m[0]} ${m[1]})`}>{s}</text>
                  : b - a > 7 ? <Glyph id={s.toLowerCase()} x={m[0]} y={m[1]} size={21} stroke="#C3CBFF" /> : null}
              </g>
            )
          })}
          {to - from > 1 ? <path d={arc(from, to, IN - 9)} fill="none" stroke="#C3CBFF" strokeWidth={8} strokeLinecap="round" strokeDasharray="0.1 11" /> : null}
          <path d={`M${orbit}Z`} fill="none" stroke="#4A5490" strokeWidth={1.5} />
          <path d={`M${CX} ${CY}L${end.join(' ')}`} stroke={DISC.MERCURY} strokeWidth={2.5} />
          {me.far > sun.far ? coins.reverse() : coins}
          <circle cx={end[0]} cy={end[1]} r={9} fill="#fff" stroke="#0F1328" strokeWidth={2.5} />
          <circle cx={CX} cy={CY} r={14} fill="#5FA8F0" />
          <text x={CX + 22} y={CY + 5} fontSize={15} fontWeight={700} fill="#E6E9F5">You</text>
        </svg>
        <p className="srkey">{to - from > 1 ? 'The white dot is where we see Mercury. The row of dots is the stretch it slides back over.' : 'The white dot is where we see Mercury among the signs.'}</p>
      </div>
      <div className="dsside srcap">
        <p>{said}</p>
      </div>
    </section>
  )
}
