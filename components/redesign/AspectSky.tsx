import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { ASPECTS } from '@/lib/interpretations/aspects'
import { DISC } from '@/lib/redesign/astro'

// The five aspects as one picture and its list (owner 12/29: mockups A and B combined). The Sun stays on the left
// horizon of the sky dome; the Moon slides to the angle of the chosen row. Colors follow the chart wheel:
// blue = easy, red and dashed = hard. Every row's text and link are in the HTML, hidden until chosen.
type Kind = 'easy' | 'hard' | 'blend'
const GROUPS: { kind: Kind; title: string; sub: string; rows: { slug: string; short: string; text: string }[] }[] = [
  { kind: 'easy', title: 'Easy', sub: 'they cooperate', rows: [
    { slug: 'sextile', short: 'A helping hand, if you take it', text: 'Two planets that get along when you give them a reason to. The help is there, but you have to use it.' },
    { slug: 'trine', short: 'Comes naturally', text: 'Two planets that work together without being asked. It can be so easy that you forget it\u2019s a strength.' },
  ] },
  { kind: 'hard', title: 'Hard', sub: 'they pull against each other', rows: [
    { slug: 'square', short: 'Friction that gets things moving', text: 'Two planets that want different things at the same time. They get in each other\u2019s way, and sorting it out is often how things get done.' },
    { slug: 'opposition', short: 'A tug of war', text: 'Two planets facing each other across the chart. You lean toward one, then the other, and learn to make room for both.' },
  ] },
  { kind: 'blend', title: 'Goes either way', sub: 'it depends on the two', rows: [
    { slug: 'conjunction', short: 'Side by side, acting as one', text: 'Two planets in the same spot act as one. Whether that feels easy depends on which two they are.' },
  ] },
]
const kindOf = (slug: string) => GROUPS.find(g => g.rows.some(r => r.slug === slug))!
const CX = 180, CY = 166, R = 140
const f = (n: number) => Math.round(n * 10) / 10
const at = (deg: number, r = R): [number, number] => [f(CX - r * Math.cos(deg * Math.PI / 180)), f(CY - r * Math.sin(deg * Math.PI / 180))]
// At 0 degrees the two discs would cover each other, so the Moon sits just above the Sun.
const rest = (slug: string) => ASPECTS[slug].degree || 14
const STARS = Array.from({ length: 44 }, (_, i) => { const [x, y] = at((i * 47 + 11) % 180, 22 + (i * 61) % 112); return [x, y, i % 5 ? 0.7 : 1.1, 0.25 + (i % 4) * 0.12] })

function Body({ p, color, icon }: { p: [number, number]; color: string; icon: 'sun' | 'moon' | 'mars' }) {
  return (
    <g transform={`translate(${p[0]} ${p[1]})`} color="rgb(var(--rd-dark))">
      <circle r={22} fill={color} opacity={0.16} />
      <circle r={16} fill={color} />
      <g transform="translate(-10 -10)"><Icon name={icon} size={20} /></g>
    </g>
  )
}

export default function AspectSky() {
  const [sel, setSel] = useState('square')
  const [deg, setDeg] = useState(rest('square'))
  const [frida, setFrida] = useState(false)   // the real example: her Mars takes the Moon's place
  const now = useRef(deg)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  function pick(slug: string, real = false) {
    setSel(slug)
    setFrida(real)
    cancelAnimationFrame(raf.current)
    const to = rest(slug)
    // Already there: her Mars starts a quarter of the way round, so there is still something to see.
    const from = real && Math.abs(now.current - to) < 30 ? 90 : now.current
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { now.current = to; setDeg(to); return }
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      now.current = from + (to - from) * (1 - Math.pow(1 - k, 3))
      setDeg(now.current)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }

  const a = ASPECTS[sel], g = kindOf(sel), sun = at(0), moon = at(deg)
  return (
    <div className="asky">
      <div className={`aspic k-${g.kind}`}>
        <svg viewBox="0 0 360 192" role="img" aria-label={`${frida ? 'Frida Kahlo\u2019s Sun and Mars' : 'The Sun and the Moon'} ${a.degree} degrees apart: ${a.name.toLowerCase()}`} fontFamily="inherit">
          <defs><radialGradient id="asky-dome" cx="50%" cy="100%" r="100%"><stop offset="0" stopColor="#262E62" /><stop offset="1" stopColor="#1A2048" /></radialGradient></defs>
          <path d={`M${CX - R} ${CY}A${R} ${R} 0 0 1 ${CX + R} ${CY}Z`} fill="url(#asky-dome)" />
          <g fill="#C3CBFF">{STARS.map((s, i) => <circle key={i} cx={s[0]} cy={s[1]} r={s[2]} opacity={s[3]} />)}</g>
          <line x1={4} y1={CY} x2={356} y2={CY} stroke="#9AA8FF" strokeWidth={1.5} />
          <path className="arc" d={`M${sun.join(' ')}A${R} ${R} 0 0 1 ${moon.join(' ')}`} />
          <path className="ray" d={`M${sun.join(' ')}L${moon.join(' ')}`} />
          {GROUPS.flatMap(x => x.rows.map(r => ({ ...r, kind: x.kind }))).filter(r => ASPECTS[r.slug].degree && r.slug !== sel).map(r => {
            const d = ASPECTS[r.slug].degree, p = at(d), l = at(d, R + 18)
            return (
              <g key={r.slug} className={`stop k-${r.kind}`} onClick={() => pick(r.slug)}>
                <circle cx={p[0]} cy={p[1]} r={20} fill="none" pointerEvents="all" />
                <circle className="dot" cx={p[0]} cy={p[1]} r={5} />
                {d < 180 ? <text x={l[0]} y={l[1] + 4} textAnchor="middle" fontSize={13} fontWeight={600}>{d}°</text> : null}
              </g>
            )
          })}
          <Body p={sun} color={DISC.SUN} icon="sun" />
          <Body p={moon} color={frida ? DISC.MARS : DISC.MOON} icon={frida ? 'mars' : 'moon'} />
        </svg>
        <p className="ascap" aria-live="polite"><b>{a.name}</b> <span>{frida ? 'Frida\u2019s Sun and Mars' : `${a.degree}\u00b0, ${g.title.toLowerCase()}`}</span></p>
      </div>
      <div className="aslist">
        {GROUPS.map(x => (
          <section key={x.kind} className={`k-${x.kind}`}>
            <h2>{x.title} <small>{x.sub}</small></h2>
            {x.rows.map(r => {
              const y = ASPECTS[r.slug], on = r.slug === sel
              return (
                <div key={r.slug} className={on ? 'asrow on' : 'asrow'}>
                  <button type="button" aria-expanded={on} aria-controls={`as-${r.slug}`} onClick={() => pick(r.slug)}>
                    <span className="deg">{y.degree}°</span>
                    <span><b>{y.name}</b><small>{r.short}</small></span>
                  </button>
                  <div className="asmore" id={`as-${r.slug}`} hidden={!on}>
                    <p>{r.text}</p>
                    <Link href={`/astrology-aspects/${y.slug}`}>More about the {y.name.toLowerCase()}</Link>
                  </div>
                </div>
              )
            })}
          </section>
        ))}
      </div>
      <section className="asreal">
        <h2>One you can see in a real chart</h2>
        <p>In <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo’s chart</Link>, the Sun is in Cancer and Mars is straight across from it in Capricorn, almost exactly 180° apart. That’s an opposition, and a very close one.</p>
        <button type="button" className="btn" onClick={() => pick('opposition', true)}>See it in Frida’s chart</button>
      </section>
    </div>
  )
}
