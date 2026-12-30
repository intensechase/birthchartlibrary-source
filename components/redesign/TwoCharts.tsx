import { useState } from 'react'
import { useGlide } from '@/lib/redesign/use-glide'
import { around, f, nameOf } from '@/lib/timing-sky'
import { DIEGO, FRIDA, MEETINGS } from '@/lib/two-charts'
import { Coin, SignBand } from './SkyParts'

// Lesson 45's picture (owner 12/30: two full rings were "really bunched up"): one connection at a time. Two large named planets
// and the line between them; everyone else is a small dot. The last button shows all four lines together.
const HERS = '#C3CBFF', HIS = '#F4C04E', IN = 62, OUT = 116, ALL = MEETINGS.length
const pt = around(0, 180)
const LINE = { easy: ['#5b8def', undefined, 'an easy line'], hard: ['#e2685d', '9 8', 'a hard line'], either: ['#C3CBFF', '1 9', 'it can go either way'] } as const
// With all four lines on, two of her planets sit too close to draw apart, so they're nudged.
const NUDGE: Record<string, number> = { VENUS: 74, SUN: 102, MERCURY: 130 }

export default function TwoCharts() {
  const [i, setI] = useState(0), [k, glide, jump] = useGlide(1)
  const all = i === ALL, one = all ? null : MEETINGS[i], shown = all ? MEETINGS : [MEETINGS[i]]
  const pick = (n: number) => { setI(n); jump(0); glide(1) }
  const lit = (side: 'her' | 'his', p: string) => shown.some(m => m[side] === p)
  const her = (p: string) => pt(all ? NUDGE[p] ?? FRIDA[p] : FRIDA[p], IN), his = (p: string) => pt(DIEGO[p], OUT), r = all ? 13 : 20
  return (
    <section className="dsky mrsky lfsky tmsky tcsky" aria-label="Where Frida Kahlo&rsquo;s and Diego Rivera&rsquo;s birth charts meet">
      <p className="dslead">Put Frida Kahlo&rsquo;s birth chart inside Diego Rivera&rsquo;s, and some of their planets connect. Look at one connection at a time.</p>
      <div className="mrctl">
        <div className="lfages tmfive">{[...MEETINGS.map(m => m.tab), 'All four'].map((t, n) => <button key={t} type="button" aria-pressed={n === i} style={{ ['--k' as string]: n === ALL ? 'var(--fg)' : LINE[MEETINGS[n].kind][0] }} onClick={() => pick(n)}>{t}</button>)}</div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={one ? `A line from Frida\u2019s ${nameOf(one.her)} to Diego\u2019s ${nameOf(one.his)}` : 'Four lines between the two charts'}>
          <SignBand pt={pt} />
          {Object.keys(FRIDA).map(p => { const a = pt(FRIDA[p], IN), b = pt(DIEGO[p], OUT); return <g key={p} opacity={0.5}>{lit('her', p) ? null : <circle cx={a[0]} cy={a[1]} r={4} fill={HERS} />}{lit('his', p) ? null : <circle cx={b[0]} cy={b[1]} r={4} fill={HIS} />}</g> })}
          {shown.map(m => { const a = her(m.her), b = his(m.his), [color, dash] = LINE[m.kind]; return <path key={m.tab} d={`M${a.join(' ')}L${f(a[0] + (b[0] - a[0]) * k)} ${f(a[1] + (b[1] - a[1]) * k)}`} stroke={color} strokeWidth={5} strokeLinecap="round" strokeDasharray={dash} /> })}
          {shown.map(m => <g key={m.tab}><Coin id={m.her} at={her(m.her)} r={r} color={HERS} /><Coin id={m.his} at={his(m.his)} r={r} color={HIS} /></g>)}
          {one ? <g fontSize={17} fontWeight={700} stroke="#141935" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
            <text x={one.herAt[0]} y={one.herAt[1]} textAnchor={one.herAt[2]} fill={HERS}>Her {nameOf(one.her)}</text>
            <text x={one.hisAt[0]} y={one.hisAt[1]} textAnchor={one.hisAt[2]} fill={HIS}>His {nameOf(one.his)}</text>
          </g> : null}
        </svg>
        <p className="tmkey">Lavender is Frida and gold is Diego. The small dots are their other planets.</p>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: one ? LINE[one.kind][0] : 'var(--fg)' }}>
        <b>{one ? one.title : 'Some easy, some not'}</b>
        <p>{one ? one.text : 'Two lines are easy (blue), one is hard (dashed red), and one can go either way (dotted). Synastry reads them all together.'}</p>
        {one ? <small>{nameOf(one.her)} {one.name} {nameOf(one.his)}: {LINE[one.kind][2]}</small> : <small>They have more lines than these four.</small>}
      </div>
    </section>
  )
}
