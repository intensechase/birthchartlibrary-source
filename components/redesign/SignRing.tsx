import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { RING_ELEMENTS, RING_MODES, RING_SIGNS, signAt, signUnder } from '@/lib/sign-ring'

// The zodiac ring at the top of lessons 4 to 9 (owner 12/29: version B, "two questions, one sign"). The triangle joins the
// three signs of an element, the square the four that move the same way, and they share one corner: the sign that is
// both. `element` is for the four element lessons: one element, no square, since its other signs aren't what the page is about; `lead="mode"` puts the square first (lesson 9).
const C = 160, R = 158, RIN = 110, RP = 106
const f = (n: number) => Math.round(n * 10) / 10
const pt = (deg: number, r: number) => { const a = deg * Math.PI / 180; return `${f(C + r * Math.cos(a))} ${f(C - r * Math.sin(a))}` }
const at = (i: number) => 195 + i * 30   // the middle of a sign; Aries begins at the left, as in a chart
const slice = (i: number) => `M${pt(at(i) - 15, R)}A${R} ${R} 0 0 0 ${pt(at(i) + 15, R)}L${pt(at(i) + 15, RIN)}A${RIN} ${RIN} 0 0 1 ${pt(at(i) - 15, RIN)}Z`
const shape = (from: number, step: number) => `M${Array.from({ length: 12 / step }, (_, j) => pt(at(from + j * step), RP)).join('L')}Z`
// The nearest way round to the same shape's next place.
const near = (from: number, to: number, n: number) => from + ((((to - from + n / 2) % n) + n) % n) - n / 2
const color = (element: number) => GROUP_COLOR[RING_ELEMENTS[element]]
const ALL = 'Pick what it\u2019s made of and how it moves, or tap any sign. Only one sign is both.'

export default function SignRing({ element, lead = 'element', say = ALL }: { element?: number; lead?: 'element' | 'mode'; say?: string }) {
  const [pick, setPick] = useState({ e: element ?? 0, m: 0 })
  const [pos, setPos] = useState({ e: element ?? 0, m: 0, still: true })
  const now = useRef({ e: element ?? 0, m: 0 })
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const go = useCallback((e: number, m: number) => {
    setPick({ e, m })
    cancelAnimationFrame(raf.current)
    const a = now.current, b = { e: near(a.e, e, 4), m: near(a.m, m, 3) }, t0 = performance.now()
    const show = (x: { e: number; m: number }, still: boolean) => { now.current = x; setPos({ ...x, still }) }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(b, true); return }
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650)), u = 1 - Math.pow(1 - k, 3)
      show(k === 1 ? b : { e: a.e + (b.e - a.e) * u, m: a.m + (b.m - a.m) * u }, k === 1)
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [])

  const tap = (ev: MouseEvent<SVGSVGElement>) => {
    const box = ev.currentTarget.getBoundingClientRect(), x = ev.clientX - box.left - box.width / 2, y = box.top + box.height / 2 - ev.clientY
    if (Math.hypot(x, y) < box.width * 0.2) return   // the name in the middle
    const s = signUnder(Math.atan2(y, x) * 180 / Math.PI - 180, element)
    go(s % 4, s % 3)
  }

  const sign = signAt(pick.e, pick.m), name = SIGN_NAMES[sign], hue = color(pick.e), modeLeads = lead === 'mode', one = element !== undefined
  const key = [`The triangle joins the three ${RING_ELEMENTS[pick.e].toLowerCase()} signs.`, `The square joins the four signs that ${RING_MODES[pick.m].verb}.`]
  const both = `${RING_ELEMENTS[pick.e]} that ${RING_MODES[pick.m].does.toLowerCase()}`
  const [dx, dy] = pt(at(sign), RP).split(' ').map(Number)
  const triangle = <path key="t" d={shape(pos.e, 4)} stroke={hue} strokeWidth={modeLeads ? 1.5 : 3.5} />
  const square = <path key="s" d={shape(pos.m, 3)} stroke="#C3CBFF" strokeWidth={modeLeads ? 3.5 : 1.25} />
  const elements = element === undefined ? (
    <div key="e" className="srrow made" role="group" aria-label="What it&rsquo;s made of">
      {RING_ELEMENTS.map((x, i) => <button key={x} type="button" aria-pressed={i === pick.e} style={{ '--k': color(i) } as CSSProperties} onClick={() => go(i, pick.m)}>{x}</button>)}
    </div>
  ) : null
  const modes = (
    <div key="m" className="srrow" role="group" aria-label="How it moves">
      {RING_MODES.map((x, i) => <button key={x.key} type="button" aria-pressed={i === pick.m} onClick={() => go(pick.e, i)}>{x.does}<small>{x.key.toLowerCase()}</small></button>)}
    </div>
  )
  return (
    <section className="dsky srsky" aria-label="The signs on the zodiac ring" style={{ '--k': hue } as CSSProperties}>
      <p className="dslead">{say}</p>
      <div className="srctl">{modeLeads ? [modes, elements] : [elements, modes]}</div>
      <div className="dspic">
        <svg viewBox="0 0 320 320" role="img" fontFamily="inherit" onClick={tap} aria-label={`${name}: ${both.toLowerCase()}.`}>
          {SIGN_NAMES.map((s, i) => {
            const on = i === sign, tri = i % 4 === pick.e, sq = !one && i % 3 === pick.m, tint = modeLeads ? sq : tri, own = GROUP_COLOR[ELEMENT_OF[s]]
            const [x, y] = pt(at(i), 134).split(' ').map(Number), size = on ? 29 : 24
            return (
              <g key={s}>
                <path d={slice(i)} fill={tint || on ? own : '#1C2245'} fillOpacity={on ? 1 : tint ? 0.24 : 1} stroke="#2E3663" />
                <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={on ? '#12162E' : tint ? own : '#A3AACB'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" opacity={on || tri || sq ? 1 : 0.55}>
                  <use href={`/icons.svg?v=2#${s.toLowerCase()}`} />
                </svg>
              </g>
            )
          })}
          <g fill="none" stroke="#C3CBFF" strokeWidth={1.5}>
            {SIGN_NAMES.map((s, i) => !one && i !== sign && (modeLeads ? i % 4 === pick.e : i % 3 === pick.m) ? <path key={s} d={slice(i)} stroke={modeLeads ? hue : undefined} /> : null)}
          </g>
          <g fill="none" strokeLinejoin="round">{one ? triangle : modeLeads ? [triangle, square] : [square, triangle]}</g>
          {pos.still ? <g key={name}><circle className="srland" cx={dx} cy={dy} r={6} fill="none" stroke="#fff" strokeWidth={2} /><circle cx={dx} cy={dy} r={6} fill="#fff" stroke="#0F1328" strokeWidth={2} /></g> : null}
          <text x={C} y={C + 9} textAnchor="middle" className="srname" fill={hue}>{name}</text>
        </svg>
        <p className="srkey">{one ? key[0] : modeLeads ? `${key[1]} ${key[0]}` : key.join(' ')}</p>
      </div>
      <div className="dsside srcap" aria-live="polite">
        <b>{both}</b><small>{RING_SIGNS[sign].dates}</small>
        <p>{RING_SIGNS[sign].line}</p>
        <Link className="tlink" href={`/zodiac-signs/${name.toLowerCase()}`}>More about {name}</Link>
      </div>
    </section>
  )
}
