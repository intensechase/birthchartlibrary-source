import { useRef, useState, type PointerEvent } from 'react'
import { BODY_KEYS, DISC, SIGN_NAMES } from '@/lib/redesign/astro'
import { OUTER, STAYS, changing, sharedSigns } from '@/lib/outer-signs'

// Lesson 25's picture (owner 12/30): pick a month of birth and see who shares all three signs. The rows slide under a fixed line.
// It moves only when the reader moves it.
const FIRST = 1925, LAST = 2030, MONTHS = (LAST - FIRST + 1) * 12 - 1, START = (1990 - FIRST) * 12 + 5
const YEAR = 365.25 * 86400000, WIDE = 11.6 // one year, in picture units
const NAME = { URANUS: 'Uranus', NEPTUNE: 'Neptune', PLUTO: 'Pluto' }
const f = (n: number) => Math.round(n * 10) / 10
const monthOf = (ms: number) => new Date(ms).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayOf = (ms: number) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const mid = (m: number) => Date.UTC(FIRST, m, 15)

export default function OuterSigns() {
  const [m, setM] = useState(START)
  const from = useRef<{ x: number; m: number } | null>(null)
  const go = (n: number) => setM(Math.min(MONTHS, Math.max(0, Math.round(n))))
  const t = mid(m), all = sharedSigns(t), born = monthOf(t)
  const x = (ms: number) => 180 + (ms - t) / YEAR * WIDE
  const pct = (ms: number) => Math.min(100, Math.max(0, (ms - mid(0)) / (mid(MONTHS) - mid(0)) * 100))
  const turning = changing(FIRST + Math.floor(m / 12), m % 12).map(p => NAME[p])
  const signs = OUTER.map((p, i) => `${NAME[p]} in ${SIGN_NAMES[all.now[i].sign]}`)
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (from.current) go(from.current.m - (e.clientX - from.current.x) * 360 / e.currentTarget.clientWidth / WIDE * 12)
  }
  const drop = () => { from.current = null }
  const decades = Array.from({ length: 16 }, (_, i) => 1900 + i * 10).filter(y => Math.abs(x(Date.UTC(y, 0, 1)) - 180) < 158)

  return (
    <section className="dsky mrsky orsky" aria-label="Who shares your outer planet signs">
      <p className="dslead">You share these three signs with people your age. Drag to the month you were born.</p>
      <div className="mrctl">
        <div className="orctl">
          <button type="button" aria-label="One month earlier" onClick={() => go(m - 1)}>&minus;</button>
          <div className="dsbar">
            <i className="track" />
            <i className="seg on" style={{ left: `${f(pct(all.from))}%`, width: `${f(Math.max(1, pct(all.to) - pct(all.from)))}%` }} />
            <input data-birth type="range" min={0} max={MONTHS} step={1} value={m} aria-label="Month of birth" aria-valuetext={`${born}: ${signs.join(', ')}`} onChange={e => go(Number(e.target.value))} />
          </div>
          <button type="button" aria-label="One month later" onClick={() => go(m + 1)}>+</button>
        </div>
        <p className="ornow">Born {born}</p>
      </div>
      <div className="dspic">
        <svg
          viewBox="0 0 360 212" role="img" fontFamily="inherit" aria-label={`Born ${born}: ${signs.join(', ')}`}
          onPointerDown={e => { from.current = { x: e.clientX, m }; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}
        >
          <clipPath id="or-box"><rect x="1" y="1" width="358" height="210" rx="14" /></clipPath>
          <g clipPath="url(#or-box)">
            <rect x="1" y="1" width="358" height="210" fill="#141935" />
            <rect x={f(x(all.from))} y="1" width={f(x(all.to) - x(all.from))} height="210" fill="#C3CBFF" opacity=".16" />
            <path d="M180 1V190" stroke="#EEF0FA" strokeWidth="2.5" />
            {OUTER.map((p, i) => {
              const y = 14 + i * 60
              return (
                <g key={p}>
                  {STAYS[p].map(s => {
                    const l = x(s.from), r = x(s.to), on = s === all.now[i]
                    if (r < 1 || l > 359) return null
                    const a = Math.max(1, l), b = Math.min(359, r), name = SIGN_NAMES[s.sign]
                    return (
                      <g key={s.from}>
                        <rect x={f(l + 0.75)} y={y + 14} width={f(Math.max(1.5, r - l - 1.5))} height="30" rx={r - l > 12 ? 8 : 1} fill={on ? DISC[p] : '#2E3663'} />
                        {b - a > name.length * 6.3 + 2 ? <text x={f((a + b) / 2)} y={y + 34} textAnchor="middle" fontSize="13" fontWeight={on ? 700 : 400} fill={on ? '#12162E' : '#A3AACB'}>{name}</text> : null}
                      </g>
                    )
                  })}
                  <g stroke="#141935" strokeWidth="6" strokeLinejoin="round" paintOrder="stroke">
                    <text x="11" y={y + 9} fontSize="15" fontWeight="700" fill={DISC[p]}>{signs[i]}</text>
                    <text x="349" y={y + 9} textAnchor="end" fontSize="14" fill="#A3AACB">{BODY_KEYS[p].split(', ').slice(0, 2).join(', ')}</text>
                  </g>
                </g>
              )
            })}
            {decades.map(y => <text key={y} x={f(x(Date.UTC(y, 0, 1)))} y="206" textAnchor="middle" fontSize="13" fill="#A3AACB">{y}</text>)}
          </g>
        </svg>
        <p className="srkey">Pale band: everyone who shares all three. Thin slivers: a planet stepping in and out of a sign.</p>
      </div>
      <div className="dsside srcap" style={{ ['--k' as string]: '#C3CBFF' }}>
        <b>Who shares all three signs</b>
        <p>Everyone born between {dayOf(all.from)} and {dayOf(all.to)}.</p>
        {turning.length
          ? <p>{turning.join(' and ')} changed sign that month. Your own birth chart shows which side of the change you were born on.</p>
          : <p>What makes them personal is the house each one is in, and whether it touches your own planets.</p>}
      </div>
    </section>
  )
}
