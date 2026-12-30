import { useCallback, useEffect, useRef, useState } from 'react'
import { DISC, SIGN_NAMES } from '@/lib/redesign/astro'
import { DAY, longDay, past, place, shortDay } from '@/lib/mercury-sky'
import { PASSES, type Pass, type Who } from '@/lib/passing-sky'

// Lesson 24's picture (owner 12/30): who is passing whom. The strip is what we see, the orbits below are what happens.
// It plays once when it comes into view, then it's the reader's to drag. The page loads at the start of the pass, so playing never jumps.
const f = (n: number) => Math.round(n * 10) / 10
const pts = (a: [number, number][]) => a.map(p => p.map(f).join(' ')).join('L')
const PLAY = 3600, DEG = 6.4, BACK = '#C3CBFF'

function Glyph({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  return (
    <svg x={f(x - size / 2)} y={f(y - size / 2)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#12162E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <use href={`/icons.svg?v=2#${id}`} />
    </svg>
  )
}

function words(p: Pass, t: number): [string, string] {
  const { from, to } = p.retro, mars = p.who === 'MARS', still = 0.8 * DAY
  if (Math.abs(t - from) < still) return [`${p.name} seems to stop`, 'From here it looks like it\u2019s sliding back.']
  if (Math.abs(t - to) < still) return [`${p.name} seems to stop`, 'From here it moves forward again.']
  if (t < from) return ['Moving forward', mars ? 'Earth is catching up with Mars.' : 'Mercury is catching up with Earth.']
  if (t < to) return ['Retrograde', mars ? 'We\u2019re passing Mars, so it looks like it\u2019s sliding back.' : 'Mercury is passing us, so it looks like it\u2019s sliding back.']
  return ['Moving forward again', mars ? 'Earth has pulled ahead of Mars.' : 'Mercury has pulled ahead of Earth.']
}

export default function PassingSky() {
  const [who, setWho] = useState<Who>('MARS')
  const [t, setT] = useState(PASSES.MARS.lo)
  const raf = useRef(0), touched = useRef(false), pic = useRef<HTMLDivElement>(null)
  const play = useCallback((p: Pass) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setT((p.retro.from + p.retro.to) / 2); return }
    setT(p.lo)
    let t0 = 0
    const step = (n: number) => {
      t0 = t0 || n
      const k = Math.min(1, (n - t0) / PLAY)
      setT(p.lo + (p.hi - p.lo) * k)
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [])
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      if (!touched.current) play(PASSES.MARS)
    }, { threshold: 0.5 })
    if (pic.current) seen.observe(pic.current)
    return () => { seen.disconnect(); cancelAnimationFrame(raf.current) }
  }, [play])

  const p = PASSES[who], color = DISC[who], { from, to, start, end } = p.retro
  const lon = p.lon(t), E = p.earth(t), M = p.spot(t), back = t >= from && t < to, [head, said] = words(p, t)
  const X = (l: number) => f(180 - past(l, p.middle) * DEG), dot = X(lon)
  const far = Math.hypot(M[0] - E[0], M[1] - E[1]), tip = [0, 1].map(i => f(E[i] + (M[i] - E[i]) * (1 + 30 / far)))
  // Names go ahead of the planet, clear of its trail, with a dark edge where they cross an orbit.
  const side = who === 'MARS' ? -1 : 1
  const label = { textAnchor: side < 0 ? 'end' : 'start', fontSize: 15, fontWeight: 700, fill: '#E6E9F5', stroke: '#141935', strokeWidth: 5, strokeLinejoin: 'round', paintOrder: 'stroke' } as const
  const trail = (at: (ms: number) => [number, number]) => { const a: [number, number][] = []; for (let d = Math.max(p.lo, t - (p.retro.from - p.lo)); d < t; d += DAY) a.push(at(d)); a.push(at(t)); return `M${pts(a)}` }
  const pct = (ms: number) => (ms - p.lo) / (p.hi - p.lo) * 100
  const date = `${longDay(t)}, ${new Date(t).getUTCFullYear()}`

  return (
    <section className="dsky mrsky pssky" aria-label="Why a planet looks retrograde">
      <p className="dslead">No planet backs up. It only looks that way when one passes another. Drag the date.</p>
      <div className="mrctl" style={{ ['--k' as string]: back ? BACK : color }}>
        <div className="srrow" role="group" aria-label="Planet">
          {(['MARS', 'MERCURY'] as const).map(w => (
            <button key={w} type="button" aria-pressed={w === who} onClick={() => { touched.current = true; setWho(w); play(PASSES[w]) }}>
              {PASSES[w].name}<small>{w === 'MARS' ? 'We pass it' : 'It passes us'}</small>
            </button>
          ))}
        </div>
        {/* Above the picture, as in lesson 38: on a phone the box below it is off the first screen. */}
        <p className="mrnow"><b>{head}</b><small>{shortDay(t)}, {new Date(t).getUTCFullYear()}</small></p>
        <div className="dsbar">
          <i className="track" />
          <i className="seg on" style={{ left: `${f(pct(from))}%`, width: `${f(pct(to) - pct(from))}%` }} />
          <input
            type="range" min={p.lo} max={p.hi} step={DAY / 4} value={t} aria-label="Date" aria-valuetext={`${date}: ${head}, ${place(lon)}`}
            onChange={e => { touched.current = true; cancelAnimationFrame(raf.current); setT(Number(e.target.value)) }}
          />
        </div>
      </div>
      <div className="dspic" ref={pic}>
        <svg viewBox="0 0 360 270" role="img" fontFamily="inherit" aria-label={`${date}: ${head}. ${p.name} is seen at ${place(lon)}`}>
          <clipPath id="ps-strip"><rect x="2" y="2" width="356" height="66" rx="14" /></clipPath>
          <clipPath id="ps-orbits"><rect x="2" y="76" width="356" height="192" rx="14" /></clipPath>
          <g clipPath="url(#ps-strip)">
            <rect x="2" y="2" width="356" height="66" fill="#1C2245" />
            {SIGN_NAMES.map((s, i) => {
              const m = X(i * 30 + 15), l = Math.max(2, m - 15 * DEG), r = Math.min(358, m + 15 * DEG)
              if (r - l < 20) return null
              return <g key={s}><path d={`M${f(m - 15 * DEG)} 2V68`} stroke="#4A5490" strokeWidth={1.5} />{r - l > 80 ? <text x={f((l + r) / 2)} y={20} textAnchor="middle" fontSize={14} fill="#A3AACB">{s}</text> : null}</g>
            })}
            <path d={`M${X(start)} 36H${X(end)}`} stroke="#5A64A0" strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 11" />
            {t > from ? <path d={`M${X(start)} 36H${t < to ? dot : X(end)}`} stroke={BACK} strokeWidth={7} strokeLinecap="round" /> : null}
            <circle cx={dot} cy={36} r={10} fill={color} stroke="#0F1328" strokeWidth={2.5} />
            <text x={dot} y={62} textAnchor="middle" fontSize={14} fontWeight={700} fill="#E6E9F5">{p.name}</text>
          </g>
          <g clipPath="url(#ps-orbits)">
            <rect x="2" y="76" width="356" height="192" fill="#141935" />
            <path d={`M${pts(p.ring)}Z`} fill="none" stroke="#4A5490" strokeWidth={1.5} />
            <path d={`M${pts(p.path)}Z`} fill="none" stroke="#4A5490" strokeWidth={1.5} />
            <path d={trail(p.earth)} fill="none" stroke="#5FA8F0" strokeWidth={6} strokeLinecap="round" opacity={0.4} />
            <path d={trail(p.spot)} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" opacity={0.4} />
            <path d={`M${E.map(f).join(' ')}L${tip.join(' ')}`} stroke={color} strokeWidth={2.5} strokeDasharray="4 5" />
            <circle cx={f(p.sun[0])} cy={f(p.sun[1])} r={15} fill={DISC.SUN} /><Glyph id="sun" x={p.sun[0]} y={p.sun[1]} size={20} />
            <circle cx={f(M[0])} cy={f(M[1])} r={13} fill={color} /><Glyph id={who.toLowerCase()} x={M[0]} y={M[1]} size={17} />
            <circle cx={f(E[0])} cy={f(E[1])} r={13} fill="#5FA8F0" />
            <text x={f(M[0] + side * 19)} y={f(M[1] + 5)} {...label}>{p.name}</text>
            <text x={f(E[0] + side * 19)} y={f(E[1] + 5)} {...label}>Earth</text>
          </g>
        </svg>
        <p className="srkey">Top: what we see from Earth. Below: what’s really happening.</p>
      </div>
      <div className="dsside srcap">
        <p>{said}</p>
      </div>
    </section>
  )
}
