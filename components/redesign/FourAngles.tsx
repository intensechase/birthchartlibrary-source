import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'
import { DISC } from '@/lib/redesign/astro'

// The four angles lesson (owner 12/29: mockup A1, "Follow the Sun"). You face south, east on the left. The chosen angle is
// where the Sun is: sunrise, noon, sunset, midnight. Tap a row or the sky itself. The faint wedge is the house that starts
// there. Every row's text and link are in the HTML, hidden until chosen.
const CX = 180, CY = 146, R = 104, H = 292
const f = (n: number) => Math.round(n * 10) / 10
const mod = (n: number) => ((n % 4) + 4) % 4
interface Angle { id: string; name: string; when: string; at: string; means: string; line: string; house: number; pill: [number, number]; word: [number, number, 'start' | 'end'] }
const ANGLES: Angle[] = [
  { id: 'AC', name: 'Ascendant', when: 'sunrise', at: 'At sunrise', means: 'You', house: 1, line: 'Where the sky comes up, in the east. It stands for you: your manner and the first impression you make.', pill: [34, CY - 36], word: [12, CY + 38, 'start'] },
  { id: 'MC', name: 'Midheaven', when: 'noon', at: 'Around noon', means: 'Public life', house: 10, line: 'The high point of the Sun\u2019s day. It stands for your public life: career and reputation.', pill: [CX + 48, CY - R], word: [CX + 78, CY - R + 5, 'start'] },
  { id: 'DC', name: 'Descendant', when: 'sunset', at: 'At sunset', means: 'Others', house: 7, line: 'Where the sky goes down, in the west. It stands for other people, partners most of all.', pill: [326, CY - 36], word: [348, CY + 38, 'end'] },
  { id: 'IC', name: 'IC, bottom of the sky', when: 'midnight', at: 'Around midnight', means: 'Private life', house: 4, line: 'The low point, under your feet. It stands for private life: home and family roots.', pill: [CX + 48, CY + R], word: [CX + 78, CY + R + 5, 'start'] },
]
const ordinal = (n: number) => (n === 1 ? '1st' : `${n}th`)
// The sky's color at sunrise, noon, sunset, and midnight: top, then near the ground.
const TOP = [[74, 74, 146], [76, 120, 200], [73, 64, 138], [20, 26, 62]]
const LOW = [[240, 166, 122], [141, 180, 234], [232, 132, 104], [38, 48, 106]]
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(',')})`
const STARS = Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 97 + 31) % 360} cy={(i * 61 + 17) % 132} r={i % 5 ? 0.8 : 1.3} opacity={f(0.35 + (i % 4) * 0.15)} />)
const spot = (quarter: number, r: number): [number, number] => {
  const a = (180 - quarter * 90) * Math.PI / 180
  return [f(CX + r * Math.cos(a)), f(CY - r * Math.sin(a))]
}

export function AnglePill({ id }: { id: string }) {
  return <span className="fapill" aria-hidden="true">{id}</span>
}

export default function FourAngles() {
  const [sel, setSel] = useState(0)
  const [v, setV] = useState(0)   // quarters of a day after sunrise
  const now = useRef(0)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const pick = (i: number) => {
    setSel(i)
    cancelAnimationFrame(raf.current)
    const from = now.current, way = mod(i - from + 2) - 2, by = way < -1.99 ? 2 : way, t0 = performance.now()   // the short way; straight across goes forward
    const show = (x: number) => { now.current = x; setV(x) }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(from + by); return }
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(from + by * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), z = 360 / box.width
    const x = (e.clientX - box.left) * z, y = (e.clientY - box.top) * z
    const far = ANGLES.map((g, n) => {   // to the nearest of its label, its words, and its place on the Sun's path
      const spots = [g.pill, [g.word[0] + (g.word[2] === 'end' ? -24 : n ? 40 : 14), g.word[1] - 5], spot(n, R)]
      return Math.min(...spots.map(p => Math.hypot(p[0] - x, p[1] - y)))
    })
    pick(far.indexOf(Math.min(...far)))
  }

  const m = mod(v), i = Math.floor(m) % 4, t = m - Math.floor(m), j = (i + 1) % 4
  const [sx, sy] = spot(m, R), night = i === 3 ? 1 - t : i === 2 ? t : 0
  const a = ANGLES[sel], from = spot(sel, 400), to = spot(sel - 1 / 3, 400)
  return (
    <div className="asky fasky">
      <div className="aspic fapic">
        <svg viewBox={`0 0 360 ${H}`} role="img" aria-label={`Facing south, east on the left. ${a.at} the Sun is at the ${a.id === 'IC' ? 'IC, the bottom of the sky' : a.name}.`} fontFamily="inherit" onClick={tap}>
          <defs>
            <linearGradient id="fa-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(TOP[i], TOP[j], t)} /><stop offset="1" stopColor={mix(LOW[i], LOW[j], t)} /></linearGradient>
            <radialGradient id="fa-glow"><stop offset="0" stopColor={DISC.SUN} stopOpacity={0.6} /><stop offset="1" stopColor={DISC.SUN} stopOpacity={0} /></radialGradient>
            <clipPath id="fa-box"><rect width="360" height={H} rx="20" /></clipPath>
          </defs>
          <g clipPath="url(#fa-box)">
            <rect width="360" height={H} fill="#1C2245" />
            <rect width="360" height={CY} fill="url(#fa-air)" />
            <g fill="#EEF0FA" opacity={f(night)}>{STARS}</g>
            <circle cx={sx} cy={sy} r={62} fill="url(#fa-glow)" />
            <rect y={CY} width="360" height={H - CY} fill="#1C2245" opacity={0.72} />
            <path d={`M${CX} ${CY}L${from}L${to}Z`} fill="#C3CBFF" opacity={0.14} />
            <circle cx={CX} cy={CY} r={R} fill="none" stroke="#EEF0FA" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="1 7" strokeLinecap="round" />
            <path d={`M0 ${CY}H360`} stroke="#C3CBFF" strokeWidth={2} />
            <path d={`M${CX} 0V${H}`} stroke="#C3CBFF" strokeWidth={1.5} opacity={0.6} />
            <path fill="#EEF0FA" transform={`translate(${CX} ${CY}) scale(.8)`} d="M-8.5-66a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M-9-55Q0-59 9-55L13-31Q13-27 9.5-28L8-36L7 0H1.5L0-24L-1.5 0H-7L-8-36L-9.5-28Q-13-27-13-31Z" />
            <circle cx={sx} cy={sy} r={20} fill={DISC.SUN} />
            <g transform={`translate(${sx} ${sy}) scale(1.08) translate(-12 -12)`} fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href="/icons.svg?v=2#sun" width={24} height={24} /></g>
            {ANGLES.map((g, n) => (
              <g key={g.id} fontWeight={700}>
                <rect x={g.pill[0] - 22} y={g.pill[1] - 14} width={44} height={28} rx={14} fill={n === sel ? '#9AA8FF' : '#2E3663'} />
                <text x={g.pill[0]} y={g.pill[1] + 5} textAnchor="middle" fontSize={15} fill={n === sel ? '#12162E' : '#EEF0FA'}>{g.id}</text>
                <text x={g.word[0]} y={g.word[1]} textAnchor={g.word[2]} fontSize={16} fill="#EEF0FA" opacity={n === sel ? 1 : 0.88}>{g.means}</text>
              </g>
            ))}
            <g fill="#C3CBFF" fontSize={14}><text x={12} y={CY + 57}>East</text><text x={348} y={CY + 57} textAnchor="end">West</text></g>
          </g>
        </svg>
        <p className="ascap" aria-live="polite"><b>{a.at}</b></p>
      </div>
      <div className="aslist falist">
        <section>
          <h2>Follow the Sun</h2>
          <ol>
            {ANGLES.map((g, n) => {
              const on = n === sel, id = `fa-${g.id.toLowerCase()}`
              return (
                <li key={g.id} className={on ? 'asrow on' : 'asrow'} style={{ ['--k' as string]: 'var(--link)' } as CSSProperties}>
                  <button type="button" aria-expanded={on} aria-controls={id} onClick={() => pick(n)}><AnglePill id={g.id} /><b>{g.name}</b><small>{g.when}</small></button>
                  <div className="asmore" id={id} hidden={!on}>
                    <p>{g.line}</p>
                    <Link href={`/astrology-houses/${g.house}`}>The {ordinal(g.house)} house starts here</Link>
                  </div>
                </li>
              )
            })}
          </ol>
          <p className="fanote">The signs, the Moon, and the planets pass the same four points every day. The Sun is just the easiest to picture.</p>
        </section>
      </div>
    </div>
  )
}
