import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'
import { DISC, SIGN_NAMES } from '@/lib/redesign/astro'
import { DIGNITY_PLANETS, dignitySigns } from '@/lib/dignities'

// Lesson 23's picture (owner 12/30, version A of three): pick a planet, and lines run from the signs that suit it straight across to the
// ones that don't. Filled marks are the strong places, hollow ones the weak, so it never rests on color. It opens finished.
const f = (n: number) => Math.round(n * 10) / 10
const at = (deg: number, r: number) => { const a = (180 + deg) * Math.PI / 180; return [f(180 + r * Math.cos(a)), f(180 - r * Math.sin(a))] }
const place = (sign: string) => (SIGN_NAMES as readonly string[]).indexOf(sign)
const mid = (sign: string) => place(sign) * 30 + 15
const band = (i: number, r: number, R: number) => `M${at(i * 30, R).join(' ')}A${R} ${R} 0 0 0 ${at(i * 30 + 30, R).join(' ')}L${at(i * 30 + 30, r).join(' ')}A${r} ${r} 0 0 1 ${at(i * 30, r).join(' ')}Z`
const name = (p: string) => p[0] + p.slice(1).toLowerCase()
const The = (p: string) => (p === 'SUN' || p === 'MOON' ? `The ${name(p)}` : name(p))
const FOUR = [
  { term: 'Domicile', plain: 'At home', means: 'It works directly and on its own terms.' },
  { term: 'Exaltation', plain: 'An honored guest', means: 'It works at a high pitch, sometimes an idealized one.' },
  { term: 'Detriment', plain: 'Far from home', means: 'It works on the opposite sign\u2019s terms.' },
  { term: 'Fall', plain: 'Little support', means: 'It gets little support from its sign.' },
]
// The article's own examples.
const EXAMPLES: Record<string, string> = {
  'MARS Aries': 'Plain, quick, and willing to act.', 'VENUS Libra': 'At ease with charm, fairness, and good company.',
  'MOON Taurus': 'Steady and contented.', 'VENUS Pisces': 'Generous and forgiving in love.',
  'MARS Libra': 'It has to pursue what it wants through negotiation rather than force.', 'VENUS Aries': 'Direct and impatient in affection.',
  'SUN Libra': 'It defines itself partly through others.', 'SATURN Aries': 'It has trouble with patience, since Aries wants things now.',
}

function Glyph({ id, x, y, s, color }: { id: string; x: number; y: number; s: number; color: string }) {
  return <svg x={f(x - s / 2)} y={f(y - s / 2)} width={f(s)} height={f(s)} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${id.toLowerCase()}`} /></svg>
}
function Mark({ kind, planet, x, y }: { kind: number; planet: string; x: number; y: number }) {
  const c = DISC[planet], strong = kind < 2, r = kind === 1 ? 14 : 17
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={strong ? c : '#141935'} stroke={strong ? 'none' : c} strokeWidth={2} strokeDasharray={kind === 3 ? '3 4' : undefined} />
      {kind === 1 ? <circle cx={x} cy={y} r={19} fill="none" stroke={c} strokeWidth={2.5} /> : null}
      <Glyph id={planet} x={x} y={y} s={r * 1.3} color={strong ? '#12162E' : c} />
    </g>
  )
}

export default function DignityRing() {
  const [planet, setPlanet] = useState('MARS')
  const [sign, setSign] = useState('Aries')
  const [k, setK] = useState(1)   // how far the lines have crossed
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const four = dignitySigns(planet), kinds = (s: string) => [0, 1, 2, 3].filter(i => four[i].includes(s))
  const c = DISC[planet], here = kinds(sign)

  function pick(p: string) {
    setPlanet(p)
    setSign(dignitySigns(p)[0][0])
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setK(1); return }
    setK(0)
    let t0 = 0
    const step = (t: number) => {
      t0 = t0 || t
      const u = Math.min(1, (t - t0) / 650)
      setK(1 - Math.pow(1 - u, 3))
      if (u < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) * 360 / b.width - 180, y = 180 - (e.clientY - b.top) * 360 / b.width
    if (Math.hypot(x, y) < 45) return   // where the lines cross, every sign is as near
    setSign(SIGN_NAMES[Math.floor((((Math.atan2(y, x) * 180 / Math.PI - 180) % 360) + 360) % 360 / 30) % 12])
  }

  return (
    <section className="dsky mrsky dgsky" aria-label="The signs that suit each planet" style={{ '--k': c } as CSSProperties}>
      <p className="dslead">Every planet has signs that suit it. The signs straight across are the ones that don&rsquo;t. Pick a planet.</p>
      <div className="mrctl plchips dgchips" role="group" aria-label="Planet">
        {DIGNITY_PLANETS.map(p => (
          <button key={p} type="button" aria-pressed={p === planet} style={{ '--k': DISC[p] } as CSSProperties} onClick={() => pick(p)}>
            <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx={13} cy={13} r={13} fill={DISC[p]} /><Glyph id={p} x={13} y={13} s={17.5} color="#12162E" /></svg>
            {name(p)}
          </button>
        ))}
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={tap} aria-label={`${The(planet)}: ${FOUR.map((x, i) => `${x.term.toLowerCase()} in ${four[i].join(' and ')}`).join(', ')}.`}>
          <circle cx={180} cy={180} r={136} fill="#141935" />
          {SIGN_NAMES.map((s, i) => {
            const n = kinds(s), strong = n.some(x => x < 2), [x, y] = at(i * 30 + 15, 157)
            return (
              <g key={s}>
                <path d={band(i, 136, 178)} fill={strong ? c : '#252C58'} stroke="#0F1328" strokeWidth={2} />
                <Glyph id={s} x={x} y={y} s={n.length ? 27 : 21} color={strong ? '#12162E' : n.length ? c : '#A3AACB'} />
              </g>
            )
          })}
          {[0, 1].flatMap(i => four[i].filter(s => i === 0 || !four[0].includes(s)).map(s => (
            <path key={`${i}${s}`} d={`M${at(mid(s), 92).join(' ')}L${at(mid(s), 92 - 184 * k).join(' ')}`} stroke={c} strokeWidth={2.5} strokeDasharray={i ? '5 6' : undefined} />
          )))}
          {SIGN_NAMES.map(s => {
            const n = kinds(s), kind = n.includes(0) && n.includes(1) ? 1 : n[0]
            if (kind === undefined || (kind > 1 && k < 1)) return null
            const [x, y] = at(mid(s), 111)
            return <Mark key={s} kind={kind} planet={planet} x={x} y={y} />
          })}
          <path d={band(place(sign), 136, 178)} fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
        </svg>
      </div>
      <div className="dsside">
        <div className="dgfour" role="group" aria-label={`Signs for ${name(planet)}`}>
          {FOUR.map((x, i) => (
            <button key={x.term} type="button" aria-pressed={here.includes(i)} onClick={() => setSign(four[i][(four[i].indexOf(sign) + 1) % four[i].length])}>
              <svg width="32" height="32" viewBox="0 0 44 44" aria-hidden="true"><Mark kind={i} planet={planet} x={22} y={22} /></svg>
              <span><small>{x.term}</small><b>{four[i].join(', ')}</b><small>{x.plain}</small></span>
            </button>
          ))}
        </div>
        <div className="srcap" aria-live="polite">
          <b>{The(planet)} in {sign}</b>
          <p>{here.length > 1 ? `It counts twice here: ${here.map(i => FOUR[i].term.toLowerCase()).join(' and ')}.`
            : here.length ? EXAMPLES[`${planet} ${sign}`] ?? FOUR[here[0]].means : 'None of the four, which is ordinary.'}</p>
          <Link className="tlink" href={`/astrology-planets/${planet.toLowerCase()}`}>More about {The(planet).replace('The', 'the')}</Link>
        </div>
      </div>
    </section>
  )
}
