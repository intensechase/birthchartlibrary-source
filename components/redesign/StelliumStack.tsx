import { useState } from 'react'
import Link from 'next/link'
import { DISC, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { FIVE, PLANETS, stacks, type By } from '@/lib/stellium'
import { Coin, Glyph } from './SkyParts'

// Lesson 27's picture (owner 12/30, version A of three): Beyoncé's ten planets stacked by sign, then by house. The planets slide
// when the switch is tapped; the first state is in the page's HTML.
const SIGN = stacks('sign'), HOUSE = stacks('house')
const VIEWS: { by: By; label: string; lit: number; tag: string; color: string }[] = [
  { by: 'sign', label: 'By sign', lit: 6, tag: 'Libra', color: GROUP_COLOR.Air },
  { by: 'house', label: 'By house', lit: 5, tag: '6th house', color: '#9AA8FF' },
]
const spot = ([c, up]: [number, number]) => [15 + c * 30, 150 - up * 31]
const KEY = [...FIVE, ...PLANETS.map(p => p[0]).filter(p => !FIVE.includes(p))]
const name = (id: string) => id[0] + id.slice(1).toLowerCase()

export default function StelliumStack() {
  const [by, setBy] = useState<By>('sign'), [k, glide] = useGlide(0), v = VIEWS[by === 'sign' ? 0 : 1]
  const pick = (b: By) => { if (b === by) return; setBy(b); glide(b === 'sign' ? 0 : 1) }
  return (
    <section className="dsky mrsky stsky" aria-label="One chart’s planets, stacked by sign and by house">
      <p className="dslead">Here are <Link className="tlink" href="/celebrity-birth-charts/beyonce">Beyonc&eacute;</Link>&rsquo;s ten planets, stacked by where they fall. Three or more in one place is a stellium.</p>
      <div className="mrctl">
        <div className="hsseg" role="group" aria-label="Stack the planets">
          {VIEWS.map(o => <button key={o.by} type="button" aria-pressed={o.by === by} onClick={() => pick(o.by)}>{o.label}</button>)}
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 222" role="img" fontFamily="inherit" aria-label={by === 'sign' ? 'Five of ten planets are in Libra' : 'Five of ten planets are in the 6th house'}>
          {SIGN_NAMES.map((s, c) => {
            const on = c === v.lit
            return (
              <g key={s}>
                <rect x={c * 30 + 1} y={6} width={28} height={162} rx={9} fill={on ? v.color : '#1C2245'} fillOpacity={on ? 0.3 : 1} />
                {by === 'sign' ? <Glyph id={s} x={c * 30 + 15} y={186} s={21} color={on ? v.color : '#A3AACB'} />
                  : <text x={c * 30 + 15} y={192} textAnchor="middle" fontSize={16} fontWeight={on ? 700 : 400} fill={on ? v.color : '#A3AACB'}>{c + 1}</text>}
              </g>
            )
          })}
          <text x={v.lit * 30 + 15} y={215} textAnchor="middle" fontSize={17} fontWeight={700} fill={v.color}>{v.tag}</text>
          {PLANETS.map(([id]) => {
            const a = spot(SIGN[id]), b = spot(HOUSE[id])
            return <Coin key={id} id={id} at={[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]} r={13.5} color={DISC[id]} />
          })}
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: v.color }}>
        {by === 'sign'
          ? <><b>Five in Libra: a sign stellium</b><p>Five planets with five different jobs, all done in Libra&rsquo;s style: partnership, fairness, taste. Her Sun is next door, in Virgo.</p></>
          : <><b>Five in the 6th: a house stellium</b><p>Here it&rsquo;s the same five planets. The 6th house is daily work and routine. You need a birth time to find this kind.</p></>}
      </div>
      <ul className="stfive" aria-label="The ten planets, the five in the stack first">{KEY.map(p => <li key={p} className={FIVE.includes(p) ? undefined : 'dim'}><svg viewBox="0 0 28 28" aria-hidden="true"><Coin id={p} at={[14, 14]} r={14} color={DISC[p]} /></svg>{name(p)}</li>)}</ul>
    </section>
  )
}
