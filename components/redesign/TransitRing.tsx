import { useState } from 'react'
import { DISC } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { HER_PLANETS, HER_VENUS, YEAR, around, dateOf, f, nameOf, near, placeOn, theName } from '@/lib/timing-sky'
import { NEAR } from '@/lib/timing-tables'
import { Coin, Glyph, SignBand } from './SkyParts'

// Lesson 37's picture (owner 12/30, "show me your vision", version A of three): Frida Kahlo's chart stays still inside while a
// planet in the sky passes her Venus. The colored parts of the bar are the days it is within 2 degrees.
const WHO: [string, string][] = [['SATURN', 'slow'], ['MARS', 'faster'], ['SUN', 'fast']]
const FOR: Record<string, string> = { SATURN: 'about five months, in three visits', MARS: 'about eight days', SUN: 'about four days' }
const PASS = ['This is the first of three passes. Tap Saturn for the next one.', 'Saturn is moving backward here. Tap it again for the last pass.', 'Saturn is moving forward again. This is the last pass.']
const pt = around(HER_VENUS)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export default function TransitRing() {
  const [p, setP] = useState('SATURN'), [day, glide, jump] = useGlide(NEAR.SATURN.hits[0])
  const lon = placeOn(p, day), gap = Math.abs(near(lon, HER_VENUS)), close = gap <= 2, hits = NEAR[p].hits, hit = hits.findIndex(h => Math.abs(h - day) < 1), color = DISC[p]
  const pick = (q: string) => {
    if (q === p) { glide(hits[hit < 0 ? Math.max(0, hits.findIndex(h => h > day)) : (hit + 1) % hits.length]); return }
    setP(q); jump(Math.max(0, NEAR[q].hits[0] - 40)); glide(NEAR[q].hits[0])
  }
  const venus = pt(HER_VENUS, 78), sky = pt(lon, 125), where = hit >= 0 ? 'exact' : close ? 'close' : `${Math.round(gap)} degrees away`
  return (
    <section className="dsky mrsky lfsky tmsky" aria-label="A planet in the sky passing Frida Kahlo&rsquo;s birth chart">
      <p className="dslead">Inside is Frida Kahlo&rsquo;s birth chart, and it never moves. Pick a planet in the sky and watch it pass her Venus.</p>
      <div className="mrctl">
        <div className="lfages tmthree">{WHO.map(([q, pace]) => <button key={q} type="button" aria-pressed={q === p} style={{ ['--k' as string]: DISC[q] }} onClick={() => pick(q)}>{nameOf(q)}<small>{pace}</small></button>)}</div>
        <div className="dsclock"><b>{dateOf(day)}</b><small>{where}</small></div>
        <div className="dsbar">
          <i className="track" />
          {NEAR[p].spans.map(([a, b]) => <i key={a} className="seg" style={{ left: `${f(a / YEAR * 100)}%`, width: `${f((b - a) / YEAR * 100)}%`, ['--k' as string]: color }} />)}
          <input type="range" min={0} max={YEAR} step={1} value={Math.round(day)} aria-label="Date" aria-valuetext={`${dateOf(day)}, ${where}`} onChange={e => jump(Number(e.target.value))} />
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`${dateOf(day)}: ${theName(p)} is ${close ? 'on' : `${Math.round(gap)} degrees from`} her Venus`}>
          <SignBand pt={pt} />
          <circle cx={180} cy={180} r={104} fill="#1C2245" stroke="#4A5490" strokeWidth={1.5} />
          {HER_PLANETS.map(([id, [at, r]]) => { const [x, y] = pt(at, r > 100 ? 78 : 50); return <g key={id}><circle cx={x} cy={y} r={11} fill="#252C58" /><Glyph id={id} x={x} y={y} s={14} color="#A3AACB" /></g> })}
          {close ? <><circle cx={venus[0]} cy={venus[1]} r={29} fill={DISC.VENUS} opacity={0.28} /><path d={`M${venus.join(' ')}L${sky.join(' ')}`} stroke="var(--linkhi)" strokeWidth={4} /></> : null}
          <Coin id="VENUS" at={venus} r={17} color={DISC.VENUS} />
          <Coin id={p} at={sky} r={18} color={color} />
          <text x={180} y={206} textAnchor="middle" fontSize={15} fill="#EEF0FA">Her birth chart</text>
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: close ? 'var(--linkhi)' : 'var(--fg)' }}>
        <b>{close ? `${cap(theName(p))} meets her Venus` : 'Not meeting right now'}</b>
        <p>{!close ? `The colored part${hits.length > 1 ? 's' : ''} of the bar show${hits.length > 1 ? '' : 's'} when ${theName(p)} is within 2 degrees of her Venus.` : p === 'SATURN' && hit >= 0 ? PASS[hit] : `Within 2 degrees counts. That year ${theName(p)} was that close for ${FOR[p]}.`}</p>
      </div>
    </section>
  )
}
