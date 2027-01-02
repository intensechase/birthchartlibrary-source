import { useRef, useState, type MouseEvent } from 'react'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { MONTHS } from '@/lib/north-node'
import { FIRST, LAST, LILAC, LINES, START, SYMBOL, lilithMonth, monthIn } from '@/lib/lilith'

// Lesson 31's picture (owner 1/1, version A of three): pick a birth month and the Moon's path turns until its far end, Lilith, points
// at a sign. The answer comes first. The path is stretched, because the real one is too close to a circle to see the difference.
const C = 180, R0 = 136, R1 = 178, E = 0.36, A = 78, MAX = LAST * 12 + 11
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
const at = (lon: number, r: number): [number, number] => { const a = (180 + lon) * Math.PI / 180; return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))] }
const slice = (a: number) => `M${at(a, R1).join(' ')}A${R1} ${R1} 0 0 0 ${at(a + 30, R1).join(' ')}L${at(a + 30, R0).join(' ')}A${R0} ${R0} 0 0 1 ${at(a, R0).join(' ')}Z`
/** A point on the path, `from` degrees past the far end. Earth is at one focus, so the far end is really farther away. */
const path = (lon: number, from: number) => at(lon + from, A * (1 - E * E) / (1 - E * Math.cos(from * Math.PI / 180)))
const color = (s: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[s]]]
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => LAST - i)

const Mark = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={LILAC} />
    <svg x={-f(r * .72)} y={-f(r * .72)} width={f(r * 1.44)} height={f(r * 1.44)} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d={SYMBOL} /></svg>
  </g>
)

export default function LilithFinder() {
  const [month, setMonth] = useState(START), [lon, glide] = useGlide(lilithMonth(START).lon)
  const head = useRef(lilithMonth(START).lon), svg = useRef<SVGSVGElement>(null)
  const go = (to: number) => {
    const m = Math.min(MAX, Math.max(FIRST * 12, to))
    setMonth(m)
    head.current += mod(lilithMonth(m).lon - head.current + 180) - 180 // the short way around, from where it was headed
    glide(head.current)
  }
  const tap = (e: MouseEvent) => {
    const b = svg.current!.getBoundingClientRect(), z = 360 / b.width, x = (e.clientX - b.left) * z - C, y = C - (e.clientY - b.top) * z
    if (Math.hypot(x, y) > R0 - 8) go(monthIn(Math.floor(mod(Math.atan2(y, x) * 180 / Math.PI - 180) / 30), month))
  }
  const { signs, note, stay } = lilithMonth(month), names = signs.map(s => SIGN_NAMES[s]).join(' or ')
  const far = path(lon, 0), up = far[1] < C // the word goes on the side away from Lilith, inside the path
  return (
    <section data-birth className="dsky mrsky lisky" aria-label="Find your Lilith sign">
      <p className="dslead">Lilith is the far end of the Moon&rsquo;s path around Earth. Pick the month you were born to find yours.</p>
      <div className="mrctl">
        <div className="nnpick">
          <select aria-label="Birth month" value={month % 12} onChange={e => go(Math.floor(month / 12) * 12 + Number(e.target.value))}>{MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
          <select aria-label="Birth year" value={Math.floor(month / 12)} onChange={e => go(Number(e.target.value) * 12 + month % 12)}>{YEARS.map(y => <option key={y}>{y}</option>)}</select>
        </div>
      </div>
      <div className="srcap" aria-live="polite">
        <b>Lilith in {signs.map((s, i) => <span key={s}>{i ? ' or ' : ''}<i style={{ color: color(s) }}>{SIGN_NAMES[s]}</i></span>)}</b>
        <p>{note || LINES[signs[0]]}</p>
        {stay ? <small>{stay}</small> : null}
      </div>
      <div className="dspic">
        <svg ref={svg} viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`The Moon\u2019s path around Earth. Its far end, Lilith, points to ${names}.`}>
          <circle cx={C} cy={C} r={R0} fill="#141935" />
          {SIGN_NAMES.map((name, i) => {
            const on = signs.includes(i), [x, y] = at(i * 30 + 15, (R0 + R1) / 2), z = on ? 26 : 21
            return (
              <g key={name}>
                <path d={slice(i * 30)} fill={on ? color(i) : '#252C58'} stroke="#0F1328" strokeWidth={2} />
                <svg x={f(x - z / 2)} y={f(y - z / 2)} width={z} height={z} viewBox="0 0 24 24" fill="none" stroke={on ? '#12162E' : '#A3AACB'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${name.toLowerCase()}`} /></svg>
              </g>
            )
          })}
          <path d={`M${at(lon, 20).join(' ')}L${at(lon, R0).join(' ')}`} stroke={LILAC} strokeWidth={2.5} strokeDasharray="3 7" strokeLinecap="round" />
          <path d={`M${Array.from({ length: 72 }, (_, i) => path(lon, i * 5).join(' ')).join('L')}Z`} fill="none" stroke="#D4DCEB" strokeWidth={3} />
          <circle cx={C} cy={C} r={12} fill="#7F89C4" />
          <text x={C} y={up ? C + 30 : C - 20} textAnchor="middle" fontSize={15} fill="#E6E9F5" stroke="#141935" strokeWidth={5} paintOrder="stroke">Earth</text>
          <Mark x={far[0]} y={far[1]} r={19} />
        </svg>
        <p className="linote">Nothing is there. It&rsquo;s only the farthest spot on the Moon&rsquo;s path, drawn here more stretched than it is.</p>
      </div>
    </section>
  )
}
