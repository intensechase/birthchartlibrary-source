import { useRef, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { LINES } from '@/lib/vertex'
import { Glyph } from './SkyParts'

// Lesson 33's picture (1/1/2027): the Vertex stays put in the west and the ring turns to the sign you pick, with an arrow coming in to you.
const C = 180, R0 = 138, R1 = 177, SPOT = 36, GEMINI = 2
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
const at = (deg: number, r: number): [number, number] => { const a = deg * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (a: number) => `M${at(a, R1).join(' ')}A${R1} ${R1} 0 0 0 ${at(a + 30, R1).join(' ')}L${at(a + 30, R0).join(' ')}A${R0} ${R0} 0 0 1 ${at(a, R0).join(' ')}Z`
const turnFor = (s: number) => SPOT - (s * 30 + 15)
const color = (s: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[s]]]

export default function VertexFinder() {
  const [sign, setSign] = useState(GEMINI), [turn, glide] = useGlide(turnFor(GEMINI))
  const head = useRef(turnFor(GEMINI)), svg = useRef<SVGSVGElement>(null)
  const go = (s: number) => {
    setSign(s)
    head.current += mod(turnFor(s) - head.current + 180) - 180 // the short way around, from where it was headed
    glide(head.current)
  }
  const tap = (e: MouseEvent) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (e.clientX - b.left) * z - C, y = C - (e.clientY - b.top) * z
    if (Math.hypot(x, y) > R0 - 8) go(Math.floor(mod(Math.atan2(y, x) * 180 / Math.PI - turn) / 30))
  }
  const v = at(SPOT, 112), tip = at(SPOT, 40), wing = (d: number) => { const a = (SPOT + d) * Math.PI / 180; return [f(tip[0] + 15 * Math.cos(a)), f(tip[1] - 15 * Math.sin(a))].join(' ') }
  return (
    <section className="dsky mrsky lisky vxsky" aria-label="Read the Vertex by sign">
      <p className="dslead">Some people walk into your life and change it. Astrologers who use the Vertex read it as how those people find you. Pick a sign to read it.</p>
      <div className="mrctl"><div className="nnpick">
        <select aria-label="Vertex sign" value={sign} onChange={e => go(Number(e.target.value))}>{SIGN_NAMES.map((n, i) => <option key={n} value={i}>Vertex in {n}</option>)}</select>
      </div></div>
      <div className="srcap" aria-live="polite">
        <b>Vertex in <i style={{ color: color(sign) }}>{SIGN_NAMES[sign]}</i></b>
        <p>{LINES[sign]}</p>
        {sign === GEMINI
          ? <small><Link className="vxlink" href="/celebrity-birth-charts/chris-pratt">Chris Pratt</Link> has this one. He was waiting tables when an actress walked in, and he ended up in her movie.</small>
          : <small>Look back: who came into your life this way?</small>}
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`The Vertex in ${SIGN_NAMES[sign]}, on the west side of the chart, with an arrow coming in to you.`}>
          <circle cx={C} cy={C} r={R0} fill="#141935" />
          {SIGN_NAMES.map((name, i) => {
            const on = i === sign, [x, y] = at(i * 30 + 15 + turn, (R0 + R1) / 2)
            return <g key={name}><path d={slice(i * 30 + turn)} fill={on ? color(i) : '#252C58'} stroke="#0F1328" strokeWidth={2} /><Glyph id={name} x={x} y={y} s={on ? 26 : 21} color={on ? '#12162E' : '#A3AACB'} /></g>
          })}
          <path d={`M${at(SPOT, 90).join(' ')}L${tip.join(' ')}M${wing(38)}L${tip.join(' ')}L${wing(-38)}`} fill="none" stroke="#EEF0FA" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={C} cy={C} r={8} fill="#EEF0FA" /><text x={C} y={C + 32} textAnchor="middle" fontSize={18} fontWeight={700} fill="#EEF0FA">You</text>
          <circle cx={v[0]} cy={v[1]} r={20} fill="#EEF0FA" /><text x={v[0]} y={v[1] + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill="#12162E">Vx</text>
          <text x={v[0] - 2} y={v[1] + 42} textAnchor="middle" fontSize={16} fontWeight={700} fill="#EEF0FA">Vertex</text>
        </svg>
      </div>
    </section>
  )
}
