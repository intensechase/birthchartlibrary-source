import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES, ordinal } from '@/lib/redesign/astro'
import { ASC, BODIES, CUSPS, HOUSE_WORDS, houseOf, houseWidth, signOf } from '@/lib/birth-sky'

// The "What is a birth chart?" lesson's picture (owner 12/29: the sky version). Four steps turn the morning sky Frida
// Kahlo was born under into her chart; on the last one, tapping a planet reads it out. Step 1 and every caption are in
// the page's HTML. It moves only when the reader asks.
const C = 180, R = 172, RIN = 142, HUB = 34
const f = (n: number) => Math.round(n * 10) / 10
const color = (sign: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[sign]]]
const pt = (lon: number, r: number): [number, number] => {
  const a = (180 + lon - ASC) * Math.PI / 180
  return [f(C + r * Math.cos(a)), f(C - r * Math.sin(a))]
}
const wedge = (from: number, to: number, r0: number, r1: number) => {
  const [a, b, c, d] = [pt(from, r1), pt(to, r1), pt(to, r0), pt(from, r0)]
  return `M${a}A${r1} ${r1} 0 0 0 ${b}L${c}A${r0} ${r0} 0 0 1 ${d}Z`
}
const ringOf = (b: { inner?: boolean }) => (b.inner ? 80 : 112)
const STARS = Array.from({ length: 40 }, (_, i) => {
  const a = ((i * 47 + 11) % 180) * Math.PI / 180, r = 30 + (i * 61) % 104
  return <circle key={i} cx={f(C - r * Math.cos(a))} cy={f(C + r * Math.sin(a))} r={i % 5 ? 0.8 : 1.3} opacity={f(0.35 + (i % 4) * 0.15)} />
})

// zoom: how close we stand; ground: where the horizon sits; round: from a square of sky (0) to a circle (1); light: daylight hiding the planets.
const STEPS = [
  { zoom: 1.35, ground: 290, round: 0, light: 1, solid: 1, names: 1, person: 1, signs: 0, houses: 0, rising: 0 },
  { zoom: 1.2, ground: 190, round: 0, light: 0, solid: 0, names: 1, person: 0.9, signs: 0, houses: 0, rising: 0 },
  { zoom: 1, ground: 180, round: 1, light: 0, solid: 0, names: 0, person: 0, signs: 1, houses: 0, rising: 1 },
  { zoom: 1, ground: 180, round: 1, light: 0, solid: 0, names: 0, person: 0, signs: 1, houses: 1, rising: 0 },
]
type View = (typeof STEPS)[number]
const LAST = STEPS.length - 1
const CAPTIONS: [string, ReactNode][] = [
  ['Look up', <>The morning <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link> was born, the Sun, the Moon, and six planets were up. Daylight hid most of them. You&rsquo;re facing south, so east is on your left.</>],
  ['Look under the ground', <>Mars and Uranus were below the horizon, on the far side of the Earth. A chart shows them too.</>],
  ['Add the signs', <>The ring is the zodiac, twelve equal slices of the sky. Leo was coming up in the east, so Leo is her rising sign.</>],
  ['Add the houses', <>Twelve numbered sections, each for a part of life. That&rsquo;s a birth chart. Tap a planet to read it.</>],
]
const SAID = [
  'The sky the morning Frida Kahlo was born: the Sun, Moon, Mercury, Venus, Jupiter, Saturn, Neptune, and Pluto above the horizon, east on the left',
  'The same sky with the ground made clear: Uranus and Mars are below the horizon',
  'The sky as a circle inside the ring of twelve signs, with Leo rising in the east',
  'Frida Kahlo\u2019s birth chart: ten planets, twelve signs, and twelve houses',
]

function Glyph({ id, x, y, size, stroke, width = 2.2 }: { id: string; x: number; y: number; size: number; stroke: string; width?: number }) {
  return (
    <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      <use href={`/icons.svg?v=2#${id}`} />
    </svg>
  )
}

export default function BirthSky() {
  const [step, setStep] = useState(0)
  const [sel, setSel] = useState(0)
  const [v, setV] = useState<View>(STEPS[0])
  const now = useRef<View>(STEPS[0])
  const raf = useRef(0)
  const dots = useRef<HTMLDivElement>(null)
  const id = useId().replace(/\W/g, '')
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const go = useCallback((n: number) => {
    setStep(n)
    cancelAnimationFrame(raf.current)
    const from = now.current, to = STEPS[n], t0 = performance.now()
    const show = (x: View) => { now.current = x; setV(x) }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650)), e = 1 - Math.pow(1 - k, 3)
      show(k === 1 ? to : Object.fromEntries((Object.keys(to) as (keyof View)[]).map(p => [p, from[p] + (to[p] - from[p]) * e])) as View)
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }, [])
  const next = () => {
    go(step + 1)
    if (step + 1 === LAST) (dots.current?.lastElementChild as HTMLElement | null)?.focus({ preventScroll: true })   // Next is about to go away
  }

  const chart = step === LAST
  // A tap picks the nearest planet, so a fingertip doesn't have to land on the coin.
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    if (!chart) return
    const box = e.currentTarget.getBoundingClientRect(), z = 360 / box.width, x = (e.clientX - box.left) * z, y = (e.clientY - box.top) * z
    const near = BODIES.map((b, i) => { const p = pt(b.drawn, ringOf(b)); return { i, d: Math.hypot(p[0] - x, p[1] - y) } }).sort((a, b) => a.d - b.d)[0]
    if (near.d < 26) setSel(near.i)
  }
  const key = (i: number) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(i) } }

  const at = (lon: number, r: number): [number, number] => { const [x, y] = pt(lon, r * v.zoom); return [x, f(y - C + v.ground)] }
  const edge = f(8 * v.round), side = f(360 - 16 * v.round), ground = f(v.ground)
  const body = BODIES[sel], sign = signOf(body.lon), house = houseOf(body.lon)
  const litSign = chart ? sign : v.rising > 0.3 ? signOf(ASC) : -1
  const sun = at(BODIES[0].drawn, ringOf(BODIES[0]))
  const tiles = [
    { role: 'Planet', name: body.name, means: body.means, k: DISC[body.id] },
    { role: 'Sign', name: SIGN_NAMES[sign], means: `${ELEMENT_OF[SIGN_NAMES[sign]].toLowerCase()} sign`, k: color(sign) },
    { role: 'House', name: ordinal(house), means: HOUSE_WORDS[house], k: 'var(--link)' },
  ]

  return (
    <section className="dsky bsky" aria-label="How the sky becomes a birth chart">
      <p className="dslead">It&rsquo;s the sky at the moment someone was born, drawn as a circle.</p>
      <div className={chart ? 'dspic tap' : 'dspic'}>
        <svg viewBox="0 0 360 360" role={chart ? 'group' : 'img'} aria-label={SAID[step]} fontFamily="inherit" onClick={tap}>
          <defs>
            <clipPath id={`${id}c`}><rect x={edge} y={edge} width={side} height={side} rx={f(20 + 152 * v.round)} /></clipPath>
            <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2E387A" /><stop offset="1" stopColor="#4A5AAA" /></linearGradient>
            <radialGradient id={`${id}s`}><stop offset="0" stopColor={DISC.SUN} stopOpacity={0.6} /><stop offset="1" stopColor={DISC.SUN} stopOpacity={0} /></radialGradient>
          </defs>
          <g clipPath={`url(#${id}c)`}>
            <rect width="360" height="360" fill="#141938" />
            <rect width="360" height={ground} fill="#3A478F" />
            <rect width="360" height={ground} fill={`url(#${id}g)`} opacity={f(1 - v.round)} />
            <g fill="#C3CBFF" opacity={0.8} transform={`translate(0 ${f(v.ground - C)})`}>{STARS}</g>
            {v.light > 0.01 ? <circle cx={sun[0]} cy={sun[1]} r={78} fill={`url(#${id}s)`} opacity={f(v.light)} /> : null}
            {v.solid > 0.01 ? (
              <g fill="#1C2245" opacity={f(v.solid)} transform={`translate(0 ${ground})`}>
                <rect width="360" height="200" /><path d="M0 1V-16Q60-34 118-8T246-10T360-20V1Z" />
              </g>
            ) : null}
          </g>
          {v.houses > 0.01 ? (
            <g opacity={f(v.houses)}>
              {chart ? <path d={wedge(CUSPS[house], CUSPS[house] + houseWidth(house), HUB, RIN)} fill="#9AA8FF" opacity={0.26} /> : null}
              {CUSPS.slice(1).map((cusp, i) => {
                const a = pt(cusp, HUB), b = pt(cusp, RIN), m = pt(cusp + houseWidth(i + 1) / 2, 50), angle = i % 3 === 0
                return (
                  <g key={cusp}>
                    <path d={`M${a}L${b}`} stroke={angle ? '#9AA8FF' : '#59639F'} strokeWidth={angle ? 1.6 : 1} />
                    <text x={m[0]} y={f(m[1] + 4.5)} fill="#C3CBFF" fontSize={13} textAnchor="middle">{i + 1}</text>
                  </g>
                )
              })}
              <circle cx={C} cy={C} r={HUB} fill="none" stroke="#59639F" />
            </g>
          ) : null}
          {v.signs > 0.01 ? (
            <g opacity={f(v.signs)}>
              {SIGN_NAMES.map((s, i) => {
                const m = pt(i * 30 + 15, 157), d = wedge(i * 30, i * 30 + 30, RIN, R), on = i === litSign
                return (
                  <g key={s}>
                    <path d={d} fill="#0F1328" />
                    <path d={d} fill={color(i)} fillOpacity={on ? 0.42 : 0.13} stroke="#2E3663" />
                    <Glyph id={s.toLowerCase()} x={m[0]} y={m[1]} size={on ? 22 : 18} stroke={color(i)} width={on ? 2.8 : 2.1} />
                  </g>
                )
              })}
            </g>
          ) : null}
          <path d={`M${f(edge / 4)} ${ground}H${f(360 - edge / 4)}`} stroke="#9AA8FF" strokeWidth={2} />
          {v.rising > 0.01 ? (
            <g opacity={f(v.rising)} fill={color(signOf(ASC))}><circle cx={8} cy={C} r={6} /><text x={46} y={201} fontSize={16} fontWeight={700}>Leo rising</text></g>
          ) : null}
          {v.person > 0.01 ? (
            <>
              <path
                fill="#EEF0FA" opacity={f(v.person)} transform={`translate(180 ${ground}) scale(${Math.round(v.zoom * 62) / 100})`}
                d="M-8.5-66a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M-9-55Q0-59 9-55L13-31Q13-27 9.5-28L8-36L7 0H1.5L0-24L-1.5 0H-7L-8-36L-9.5-28Q-13-27-13-31Z"
              />
              <g fill="#E6E9F5" fontSize={15} opacity={f(v.person)}><text x={16} y={f(v.ground + 24)}>East</text><text x={344} y={f(v.ground + 24)} textAnchor="end">West</text></g>
            </>
          ) : null}
          {BODIES.map((b, i) => {
            const [x, y] = at(b.drawn, ringOf(b)), r = i < 2 ? 14 : 11.5, seen = houseOf(b.lon) < 7 ? 1 - v.solid : 1
            if (seen < 0.02) return null
            const name = `${b.name}, ${SIGN_NAMES[signOf(b.lon)]}, ${ordinal(houseOf(b.lon))} house`
            return (
              <g key={b.id} className="bsp" opacity={f(seen)} {...(chart ? { tabIndex: 0, role: 'button', 'aria-label': name, 'aria-pressed': sel === i, onKeyDown: key(i) } : {})}>
                <circle className="hit" cx={x} cy={y} r={18} fill="transparent" />
                {chart && sel === i ? <circle cx={x} cy={y} r={r + 5} fill="none" stroke="#EEF0FA" strokeWidth={2} /> : null}
                <g opacity={i ? f(1 - v.light * 0.5) : 1}><circle cx={x} cy={y} r={r} fill={DISC[b.id]} /><Glyph id={b.id.toLowerCase()} x={x} y={y} size={i < 2 ? 19 : 16} stroke="#12162E" /></g>
                {v.names > 0.01 ? <text x={f(x + b.label[0])} y={f(y + b.label[1])} textAnchor={b.label[2]} fontSize={14} fill="#EEF0FA" opacity={f(v.names)}>{b.name}</text> : null}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="dsside">
        <div className="bsnav">
          <div className="bsdots" ref={dots}>
            {CAPTIONS.map(([t], i) => <button key={t} type="button" aria-label={`Step ${i + 1}: ${t}`} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}><i>{i + 1}</i></button>)}
          </div>
          {chart ? null : <button type="button" className="btn" onClick={next}>Next</button>}
        </div>
        <div className="bscap" aria-live="polite">
          {CAPTIONS.map(([t, words], i) => <div key={t} hidden={i !== step}><b>{t}</b><p>{words}</p></div>)}
          {chart ? (
            <div className="dstiles">
              {tiles.map(t => <div key={t.role} className="dstile" style={{ ['--k' as string]: t.k } as CSSProperties}><small className="role">{t.role}</small><b>{t.name}</b><small>{t.means}</small></div>)}
            </div>
          ) : null}
        </div>
        {chart ? <Link className="btn" href="/birth-chart?ref=birth-chart-lesson">Make your own chart</Link> : null}
      </div>
    </section>
  )
}
