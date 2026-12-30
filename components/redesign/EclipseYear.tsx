import { useCallback, useEffect, useRef, useState } from 'react'
import { SHADOW_R, SUN_R, TALL, YEAR, drawnLat, moonR, said } from '@/lib/eclipse-year'

// Lesson 36's picture (owner 12/30, version A of three): slide through the New and Full Moons of 2027 and see which ones line up.
// The dotted line is the Sun's path. On it sits the Sun (New Moon) or Earth's shadow (Full Moon); the Moon crosses above, below, or over it.
const START = 1, MID = 135, GOLD = '#F4C04E', PALE = '#EEF0FA'
const HITS = YEAR.flatMap((m, i) => (m.kind ? [i] : []))
const STARS = Array.from({ length: 36 }, (_, i) => [(i * 97) % 360, (i * 61) % 270, i % 3 ? 0.8 : 1.3])
const f = (n: number) => Math.round(n * 10) / 10

export default function EclipseYear() {
  const [i, setI] = useState(START)
  const [lat, setLat] = useState(drawnLat(YEAR[START]))
  const now = useRef({ i: START, lat: drawnLat(YEAR[START]) })
  const raf = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const box = useRef<HTMLDivElement>(null)
  const go = useCallback((n: number) => {
    clearTimeout(timer.current)
    cancelAnimationFrame(raf.current)
    const from = now.current.lat, to = drawnLat(YEAR[n]), t0 = performance.now()
    const put = (x: number) => { now.current = { i: n, lat: x }; setLat(x) }
    setI(n)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { put(to); return }
    now.current.i = n
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 500))
      put(from + (to - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [])

  // Once, when the picture is first on screen: from a near miss to the year's first eclipse.
  useEffect(() => {
    const seen = new IntersectionObserver(es => {
      if (!es.some(x => x.isIntersecting)) return
      seen.disconnect()
      timer.current = setTimeout(() => { if (now.current.i === START) go(HITS[0]) }, 1400)
    }, { threshold: 0.4 })
    if (box.current) seen.observe(box.current)
    return () => { seen.disconnect(); clearTimeout(timer.current); cancelAnimationFrame(raf.current) }
  }, [go])

  const m = YEAR[i], y = f(MID - lat * TALL), r = moonR(m), above = m.lat > 0, hit = m.kind !== '', next = HITS.find(n => n > i) ?? HITS[0]
  const path = (x: number) => f(MID - (lat + (m.up * (x - 180)) / 360 * 2.6) * TALL)
  // Each label goes on the side where the Moon's path isn't.
  const covered = hit && !m.full, right = above === m.up < 0
  // The node is where the two lines cross: a dot, or a pointer when the Sun and Moon cover it.
  const node = f(180 - (lat * 360) / (2.6 * m.up)), inView = node > 20 && node < 340, hidden = Math.abs(node - 180) < 24
  const total = m.kind.startsWith('Total')
  return (
    <section className="dsky mrsky ecsky" aria-label="The New and Full Moons of 2027">
      <p className="dslead">Slide through every New and Full Moon of 2027. Most pass above or below. Five line up, and those are the eclipses.</p>
      <div className="mrctl">
        <div className="mrnow"><p><b style={{ color: hit ? GOLD : 'var(--fg)' }}>{m.date}</b><small>{m.full ? 'Full Moon' : 'New Moon'}</small></p><button type="button" onClick={() => go(next)}>Next eclipse</button></div>
        <div className="dsbar">
          {YEAR.map((x, n) => <i key={x.iso} className={`seg${x.kind ? ' hit' : ''}${n === i ? ' on' : ''}`} style={{ left: `${f(n / (YEAR.length - 1) * 100)}%` }} />)}
          <i className="track" />
          <input type="range" min={0} max={YEAR.length - 1} step={1} value={i} aria-label="New and Full Moons of 2027" aria-valuetext={`${m.date}, ${m.full ? 'Full Moon' : 'New Moon'}, ${m.kind || 'no eclipse'}`} onChange={x => go(Number(x.target.value))} />
        </div>
      </div>
      <div className="dspic" ref={box}>
        <svg viewBox="0 0 360 270" role="img" fontFamily="inherit" aria-label={`${m.date}: ${said(m)}`}>
          <rect width={360} height={270} fill="#141935" />
          {STARS.map(([x, sy, sr], n) => <circle key={n} cx={x} cy={sy} r={sr} fill="#8E97C4" opacity={0.55} />)}
          <path d={`M0 ${MID}H360`} stroke={GOLD} strokeOpacity={0.75} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
          <path d={`M0 ${path(0)}L360 ${path(360)}`} stroke="#C3CBFF" strokeWidth={2} />
          {m.full
            ? <><circle cx={180} cy={MID} r={SHADOW_R} fill="#C97A72" fillOpacity={0.28} /><circle cx={180} cy={MID} r={9} fill="#4A2632" stroke="#C97A72" strokeWidth={1.5} /></>
            : <><circle cx={180} cy={MID} r={total ? 44 : 32} fill={GOLD} opacity={total ? 0.3 : 0.18} /><circle cx={180} cy={MID} r={SUN_R} fill={GOLD} /></>}
          <circle cx={180} cy={y} r={r} fill={m.full ? PALE : '#262D58'} fillOpacity={m.full && hit ? 0.8 : 1} stroke={PALE} strokeWidth={m.full || hit ? 0 : 1.5} />
          {covered ? null : <text x={right ? 204 : 156} y={Math.max(18, f(y + (above ? -10 : 22)))} textAnchor={right ? 'start' : 'end'} fontSize={16} fill={PALE}>Moon</text>}
          <text x={covered ? 226 : 208} y={(covered ? m.up > 0 : above) ? MID + 24 : MID - 12} fontSize={16} fill={m.full ? '#F0A59E' : GOLD}>{m.full ? 'Earth\u2019s shadow' : 'Sun'}</text>
          {inView && !hidden && <><circle cx={node} cy={MID} r={5} fill={PALE} /><text x={Math.min(332, Math.max(28, node))} y={MID - 16} textAnchor="middle" fontSize={15} fill={PALE}>Node</text></>}
          {inView && hidden && <><path d={`M180 ${MID + (total ? 46 : 34)}V${MID + 62}`} stroke={PALE} strokeWidth={1.5} /><text x={180} y={MID + 80} textAnchor="middle" fontSize={15} fill={PALE}>Node</text></>}
          <text x={node > 20 && node < 100 ? 350 : 10} textAnchor={node > 20 && node < 100 ? 'end' : 'start'} y={node > 20 && node < 100 ? MID + 20 : path(0) < MID ? MID + 20 : MID - 10} fontSize={14} fill="#A3AACB">Sun&rsquo;s path</text>
        </svg>
        <p className="srkey">The solid line is the Moon&rsquo;s path. It crosses the Sun&rsquo;s at a node. Sizes are not to scale.</p>
      </div>
      <div className="srcap" style={{ ['--k' as string]: hit ? GOLD : 'var(--fg)' }}><b>{m.kind || 'No eclipse'}</b><p>{said(m)}</p></div>
    </section>
  )
}
