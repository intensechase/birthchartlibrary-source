import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { ASC, BODIES, CUSPS, houseWidth, signOf } from '@/lib/birth-sky'
import { MOON_DAY } from '@/lib/day-sky'

// The "No birth time?" lesson's picture (owner 12/29: one switch, answers in plain sight). Take Frida Kahlo's birth time
// away: the houses and rising sign fade, the Moon spreads over everywhere it was that day, the rest stays. The wheel is
// held still on purpose, so it shows that the planets' signs don't depend on the time. The answers never hide.
const C = 180, R = 168, RIN = 138, HUB = 34
const f = (n: number) => Math.round(n * 10) / 10
const color = (sign: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[sign]]]
const pt = (lon: number, r: number): [number, number] => {
  const a = (180 + lon - ASC) * Math.PI / 180
  return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))]
}
const slice = (sign: number) => {
  const [a, b, c, d] = [pt(sign * 30, R), pt(sign * 30 + 30, R), pt(sign * 30 + 30, RIN), pt(sign * 30, RIN)]
  return `M${a}A${R} ${R} 0 0 0 ${b}L${c}A${RIN} ${RIN} 0 0 1 ${d}Z`
}
const ANSWERS = [
  ['Keep', 'The Sun, the planets, and the aspects between them. Once in a while, one of them changes signs that day.'],
  ['Check', 'The Moon. It changes signs on a little under half of all days. It did on Frida\u2019s.'],
  ['Skip', 'The rising sign and the houses.'],
]

function Glyph({ id, x, y, size, stroke, width = 2.2 }: { id: string; x: number; y: number; size: number; stroke: string; width?: number }) {
  return (
    <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <use href={`/icons.svg?v=2#${id}`} />
    </svg>
  )
}

export default function NoTime() {
  const [timed, setTimed] = useState(true)
  const [v, setV] = useState(1)   // 1 = with her time, 0 = without
  const now = useRef(1)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const pick = useCallback((on: boolean) => {
    setTimed(on)
    cancelAnimationFrame(raf.current)
    const from = now.current, to = on ? 1 : 0, t0 = performance.now()
    const show = (x: number) => { now.current = x; setV(x) }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(k === 1 ? to : from + (to - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [])

  const rising = signOf(ASC), gone = 1 - v
  const moonHome = BODIES[1].drawn, mid = (MOON_DAY[0] + MOON_DAY[1]) / 2
  const from = pt(moonHome + (MOON_DAY[0] - moonHome) * gone, 112), to = pt(moonHome + (MOON_DAY[1] - moonHome) * gone, 112)
  return (
    <section className="dsky ntsky" aria-label="A birth chart with and without a birth time">
      <p className="dslead">You lose the rising sign and the houses. You keep almost everything else. Here is <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link>&rsquo;s chart. Take her birth time away and see.</p>
      <div className="ntswitch" role="group" aria-label="Frida Kahlo&rsquo;s birth time">
        <button type="button" aria-pressed={timed} onClick={() => pick(true)}>With her time</button>
        <button type="button" aria-pressed={!timed} onClick={() => pick(false)}>Without it</button>
      </div>
      <div className="dspic">
        <svg
          viewBox="0 0 360 360" role="img" fontFamily="inherit"
          aria-label={timed ? 'Frida Kahlo\u2019s chart with her birth time: ten planets, twelve houses, Leo rising' : 'Frida Kahlo\u2019s chart without a birth time: no houses and no rising sign, the Moon in Taurus or Gemini, every other planet in the same place'}
        >
          <circle cx={C} cy={C} r={R} fill="#141938" />
          {v > 0.01 ? (
            <g opacity={f(v)}>
              {CUSPS.slice(1).map((cusp, i) => {
                const m = pt(cusp + houseWidth(i + 1) / 2, 50), angle = i % 3 === 0
                return (
                  <g key={cusp}>
                    <path d={`M${pt(cusp, HUB)}L${pt(cusp, RIN)}`} stroke={angle ? '#9AA8FF' : '#59639F'} strokeWidth={angle ? 1.8 : 1} />
                    <text x={m[0]} y={f(m[1] + 4.5)} fill="#C3CBFF" fontSize={13} textAnchor="middle">{i + 1}</text>
                  </g>
                )
              })}
              <circle cx={C} cy={C} r={HUB} fill="none" stroke="#59639F" />
            </g>
          ) : null}
          {SIGN_NAMES.map((s, i) => {
            const m = pt(i * 30 + 15, (R + RIN) / 2), lit = i === rising ? v : 0
            return (
              <g key={s}>
                <path d={slice(i)} fill="#0F1328" />
                <path d={slice(i)} fill={color(i)} fillOpacity={Math.round((0.13 + 0.29 * lit) * 100) / 100} stroke="#2E3663" />
                <Glyph id={s.toLowerCase()} x={m[0]} y={m[1]} size={f(18 + 4 * lit)} stroke={color(i)} width={f(2.1 + 0.7 * lit)} />
              </g>
            )
          })}
          {v > 0.01 ? <g opacity={f(v)} fill={color(rising)}><circle cx={8} cy={C} r={6} /><text x={48} y={199} fontSize={15} fontWeight={700}>Leo rising</text></g> : null}
          {gone > 0.01 ? <path d={`M${from}A112 112 0 0 0 ${to}`} fill="none" stroke={DISC.MOON} strokeWidth={30} strokeLinecap="round" opacity={f(gone * 0.35)} /> : null}
          {BODIES.map((b, i) => {
            const [x, y] = pt(i === 1 ? moonHome + (mid - moonHome) * gone : b.drawn, b.inner ? 80 : 112), r = i < 2 ? 14 : 11.5
            return (
              <g key={b.id}>
                <circle cx={x} cy={y} r={r} fill={DISC[b.id]} />
                <Glyph id={b.id.toLowerCase()} x={x} y={y} size={i < 2 ? 19 : 16} stroke="#12162E" />
                {i === 1 && gone > 0.01 ? (
                  <g opacity={f(gone)}>
                    <circle cx={x + 14} cy={y - 13} r={9} fill="#EEF0FA" /><text x={x + 14} y={f(y - 8)} fontSize={14} fontWeight={700} fill="#12162E" textAnchor="middle">?</text>
                    <text fontSize={14} fill="#EEF0FA"><tspan x={163} y={102}>Taurus or</tspan><tspan x={163} y={119}>Gemini</tspan></text>
                  </g>
                ) : null}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="dsside">
        <dl className="ntlist">{ANSWERS.map(([word, line]) => <div key={word}><dt>{word}</dt><dd>{line}</dd></div>)}</dl>
        <Link className="btn" href="/birth-chart?ref=no-time-lesson">Make a chart without a time</Link>
      </div>
    </section>
  )
}
