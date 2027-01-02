import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Disc } from './Disc'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES, signIcon } from '@/lib/redesign/astro'
import { NEW_YORK, inWords, riseMinutes } from '@/lib/rise-times'

// The rising signs lesson (owner 12/29: mockup B's picture run by A's list). You stand facing east; the chosen sign is the
// one coming up over the hills, the sign before it is higher, the next is still under the ground. The list is the page's
// own twelve signs, so nothing is said twice. Every row's text and link are in the HTML, hidden until chosen.
const f = (n: number) => Math.round(n * 10) / 10
const mod = (n: number) => ((n % 12) + 12) % 12
const color = (i: number) => GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[i]]]
const TIMES = riseMinutes(NEW_YORK)
const STARS = Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 97 + 31) % 360} cy={(i * 61 + 17) % 158} r={i % 5 ? 0.8 : 1.3} opacity={f(0.35 + (i % 4) * 0.15)} />)

export default function EastSky({ rows }: { rows: { name: string; ruler: string; modern: string | null; line: string }[] }) {
  const [sel, setSel] = useState(0)
  const [v, setV] = useState(0)   // which sign is on the horizon; between two whole numbers while the sky turns
  const now = useRef(0)
  const raf = useRef(0)
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const turn = (by: number) => {
    cancelAnimationFrame(raf.current)
    const from = now.current, t0 = performance.now()
    const show = (x: number) => { now.current = x; setV(x) }
    if (calm()) { show(from + by); return }
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(from + by * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  const pick = (i: number) => { setSel(i); turn(mod(i - now.current + 6) - 6) }   // the short way round
  const next = () => {
    const i = mod(sel + 1)
    setSel(i)
    turn(mod(i - now.current))   // the sky only turns one way
    requestAnimationFrame(() => list.current?.children[i]?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }))
  }

  const near = Math.round(v)
  return (
    <div className="asky esky">
      <div className="aspic espic" style={{ ['--k' as string]: color(sel) } as CSSProperties}>
        <svg viewBox="0 0 360 232" role="img" aria-label={`Looking east: ${SIGN_NAMES[sel]} is coming up over the hills`} fontFamily="inherit">
          <defs>
            <linearGradient id="esky-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B2250" /><stop offset=".8" stopColor="#4A5AAA" /></linearGradient>
            <clipPath id="esky-box"><rect width="360" height="232" rx="20" /></clipPath>
          </defs>
          <g clipPath="url(#esky-box)">
            <rect width="360" height="232" fill="url(#esky-air)" />
            <g fill="#C3CBFF">{STARS}</g>
            <path d="M80 232L330 -18" stroke="#9AA8FF" strokeWidth={1.5} strokeDasharray="1 7" strokeLinecap="round" />
            {[-3, -2, -1, 0, 1, 2].map(o => {
              const j = near + o, d = v - j, i = mod(j), close = Math.max(0, 1 - Math.abs(d)), r = 20 + close * 15
              return (
                <g key={j} transform={`translate(${f(170 + d * 66)} ${f(142 - d * 66)})`} opacity={f(0.6 + close * 0.4)}>
                  <circle r={f(r + 9)} fill={color(i)} opacity={f(close * 0.24)} />
                  <circle r={f(r)} fill={color(i)} />
                  <g transform={`scale(${f(r * 0.52) / 10}) translate(-12 -12)`} fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                    <use href={`/icons.svg?v=2#${signIcon(SIGN_NAMES[i])}`} width={24} height={24} />
                  </g>
                </g>
              )
            })}
            <path d="M0 232V164Q50 146 104 160T214 164T300 160T360 148V232Z" fill="#252C58" />
            <path d="M0 232V194Q90 176 180 190T360 182V232Z" fill="#1A2048" />
            <path fill="#EEF0FA" transform="translate(296 200) scale(.92)" d="M-8.5-66a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M-9-55Q0-59 9-55L13-31Q13-27 9.5-28L8-36L7 0H1.5L0-24L-1.5 0H-7L-8-36L-9.5-28Q-13-27-13-31Z" />
            <g fill="#E6E9F5" fontSize={14}><text x={16} y={220}>North</text><text x={170} y={220} textAnchor="middle" fontWeight={700}>East</text><text x={344} y={220} textAnchor="end">South</text></g>
          </g>
        </svg>
        <div className="escap">
          <p className="ascap" aria-live="polite"><b>{SIGN_NAMES[sel]} rising</b></p>
          <button type="button" className="btn" onClick={next}>Next sign</button>
        </div>
      </div>
      <div className="aslist eslist" id="signs">
        <section>
          <h2>The twelve rising signs</h2>
          <ol ref={list}>
            {rows.map((r, i) => {
              const on = i === sel, id = `es-${r.name.toLowerCase()}`
              return (
                <li key={r.name} className={on ? 'asrow on' : 'asrow'} style={{ ['--k' as string]: color(i) } as CSSProperties}>
                  <button type="button" aria-expanded={on} aria-controls={id} onClick={() => pick(i)}>
                    <Disc disc={{ color: color(i), icon: signIcon(r.name) }} size={36} iconSize={22} />
                    <b>{r.name} rising</b>
                  </button>
                  <div className="asmore" id={id} hidden={!on}>
                    {r.line ? <p>{r.line}</p> : null}
                    <small>Ruled by {r.ruler === 'Sun' || r.ruler === 'Moon' ? `the ${r.ruler}` : r.ruler}{r.modern ? ` (modern: ${r.modern})` : ''}. Takes about {inWords(TIMES[i])} to come up over New York.</small>
                    <Link href={`/rising-signs/${r.name.toLowerCase()}`}>More about {r.name} rising</Link>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
        <section className="asreal">
          <h2>Which one is yours?</h2>
          <p>It depends on the time and place you were born. If you know both, you can look it up now.</p>
          <Link className="btn" href="/calculators/rising-sign">Find your rising sign</Link>
        </section>
      </div>
    </div>
  )
}

/** One still strip: the twelve signs, each as wide as the time it takes to rise. */
export function RiseStrip() {
  return (
    <figure className="estrip">
      <div role="img" aria-label={`How long each sign takes to rise over New York: ${SIGN_NAMES.map((s, i) => `${s} ${inWords(TIMES[i])}`).join(', ')}`}>
        {SIGN_NAMES.map((s, i) => (
          <span key={s} style={{ flexGrow: Math.round(TIMES[i]), ['--k' as string]: color(i) } as CSSProperties}>
            <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><use href={`/icons.svg?v=2#${signIcon(s)}`} /></svg>
          </span>
        ))}
      </div>
      <figcaption>One day over New York. The wider the block, the longer that sign takes to rise.</figcaption>
    </figure>
  )
}
