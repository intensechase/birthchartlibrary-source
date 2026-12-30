import { useState } from 'react'
import { useGlide } from '@/lib/redesign/use-glide'
import { around, f, nameOf, near } from '@/lib/timing-sky'
import { HERS, HIS, PAIRS, degOf, halfway, signOf } from '@/lib/composite'
import { Coin, SignBand } from './SkyParts'

// Lesson 46's picture: one planet at a time, as in lesson 45. His and hers slide together and become one white planet.
// White is always the two of them: the planet, its sign, and the words. His ring is inside, hers outside, so two Moons 7 degrees apart don't cover each other.
const IN = 40, OUT = 126, MID = (IN + OUT) / 2, ALL = PAIRS.length
const pt = around(318) // Aquarius at the top, where most of it happens
const place = (lon: number) => `${degOf(lon)} ${signOf(lon)}`

export default function HalfwayChart() {
  const [i, setI] = useState(0), [k, glide, jump] = useGlide(1)
  const all = i === ALL, p = all ? null : PAIRS[i], mid = p ? halfway(p.his, p.hers) : 322
  const name = p ? nameOf(p.id) : ''
  const pick = (n: number) => { setI(n); jump(0); glide(1) }
  const slide = (from: number, r: number) => pt(from + near(mid, from) * k, r + (MID - r) * k)
  const apart = p ? Math.abs(near(p.hers, p.his)) : 0
  return (
    <section className="dsky mrsky lfsky tmsky tcsky hcsky" aria-label="Paul Newman&rsquo;s and Joanne Woodward&rsquo;s composite chart, one planet at a time">
      <p className="dslead">Movie stars Paul Newman and Joanne Woodward were married for 50 years. Tap a planet, and his and hers meet halfway. That&rsquo;s how two charts become one.</p>
      <div className="mrctl">
        <div className="lfages tmfive">{[...PAIRS.map(q => nameOf(q.id)), 'All four'].map((t, n) => <button key={t} type="button" aria-pressed={n === i} style={{ ['--k' as string]: 'var(--fg)' }} onClick={() => pick(n)}>{t}</button>)}</div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={p ? `His ${name} at ${place(p.his)} and her ${name} at ${place(p.hers)} meet at ${place(mid)}` : 'The composite Sun, Moon, and Venus in Aquarius, and Mars in Pisces'}>
          <SignBand pt={pt} lit={k === 1 ? Math.floor(mid / 30) : undefined} also={k === 1 && all ? 11 : undefined} color="#fff" />
          {p ? <>
            {([[p.his, IN, HIS], [p.hers, OUT, HERS]] as const).map(([lon, r, c]) => {
              const a = pt(lon, r), b = slide(lon, r)
              return <g key={c}><path d={`M${a.join(' ')}L${b.join(' ')}`} stroke={c} strokeWidth={4} strokeLinecap="round" /><Coin id={p.id} at={a} r={17} color={c} />{k < 1 ? <Coin id={p.id} at={b} r={17} color={c} /> : null}</g>
            })}
            {k === 1 ? <Coin id={p.id} at={pt(mid, MID)} r={23} color="#fff" /> : null}
            <g fontSize={17} fontWeight={700} stroke="#141935" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
              <text x={p.hisAt[0]} y={p.hisAt[1]} textAnchor={p.hisAt[2]} fill={HIS}>Newman</text>
              <text x={p.hersAt[0]} y={p.hersAt[1]} textAnchor={p.hersAt[2]} fill={HERS}>Woodward</text>
            </g>
          </> : PAIRS.map(q => <g key={q.id} opacity={f(k * 10) / 10}><Coin id={q.id} at={pt(halfway(q.his, q.hers), q.allR)} r={13} color="#fff" /><text x={q.allAt[0]} y={q.allAt[1]} textAnchor={q.allAt[2]} fontSize={16} fontWeight={700} fill="#fff">{nameOf(q.id)}</text></g>)}
          <g textAnchor="middle" opacity={f(k * 10) / 10}>
            <text x={180} y={242} fontSize={26} fontWeight={700} fill="#fff">{p ? `${degOf(mid)}\u00b0 ${signOf(mid)}` : 'One chart'}</text>
            <text x={180} y={266} fontSize={16} fill="#A3AACB">{p ? `the composite ${name}` : 'for the two of them'}</text>
          </g>
        </svg>
        <p className="tmkey">White is the two of them together.</p>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: 'var(--fg)' }}>
        <b>{p ? p.title : 'Three in Aquarius, one in Pisces'}</b>
        <p>{p ? p.text : 'That\u2019s the start of their composite. You read it like anybody\u2019s birth chart, except it belongs to two people.'}</p>
        <small>{p ? `His ${place(p.his)}, hers ${place(p.hers)}, ${Math.round(apart)}\u00b0 apart` : 'The full chart has all the planets.'}</small>
      </div>
    </section>
  )
}
