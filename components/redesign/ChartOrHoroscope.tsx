import { useState } from 'react'
import Link from 'next/link'
import { CUSPS, ASC, houseWidth } from '@/lib/birth-sky'
import { ROWS } from '@/lib/chart-or-horoscope'
import { FRIDA } from '@/lib/read-chart'
import { DISC, ELEMENT_OF, GROUP_COLOR } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { around, f, slice } from '@/lib/timing-sky'
import { Coin, SignBand } from './SkyParts'

// Lesson 2's picture (1/1/2027, version A of three): Frida Kahlo's whole chart, then only what a horoscope knows about her, her Sun sign.
const CANCER = 3, pt = around(ASC, 180)
const SAY = [
  ['It knows her in detail', 'It\u2019s one person\u2019s sky, from the date, time, and place she was born. It never changes.'],
  ['It knows one thing about her', 'She\u2019s a Cancer. It says what today\u2019s sky might mean for every Cancer at once.'],
]

export default function ChartOrHoroscope() {
  const [column, setColumn] = useState(false), [v, glide] = useGlide(1)
  const pick = (c: boolean) => { setColumn(c); glide(c ? 0 : 1) }
  const i = column ? 1 : 0
  return (
    <section className="dsky mrsky chsky" aria-label="What a birth chart and a horoscope each know about Frida Kahlo">
      <p className="dslead">A birth chart is about one person. A horoscope, the kind in a magazine or an app, is for everyone with the same Sun sign. See what each one knows about <Link className="tlink" href="/celebrity-birth-charts/frida-kahlo">Frida Kahlo</Link>.</p>
      <div className="mrctl"><div className="ntswitch" role="group" aria-label="Birth chart or horoscope">
        <button type="button" aria-pressed={!column} onClick={() => pick(false)}>Birth chart</button>
        <button type="button" aria-pressed={column} onClick={() => pick(true)}>Horoscope</button>
      </div></div>
      <div className="srcap" aria-live="polite"><b>{SAY[i][0]}</b><p>{SAY[i][1]}</p></div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" onClick={() => pick(!column)} aria-label={column ? 'Only one slice of the zodiac is lit: Cancer, with her Sun somewhere in it.' : 'Frida Kahlo\u2019s whole birth chart: ten planets, twelve houses, and Leo rising.'}>
          <SignBand pt={pt} lit={CANCER} color={GROUP_COLOR[ELEMENT_OF.Cancer]} />
          {v < 0.99 ? (
            <g opacity={f(1 - v)}>
              <path d={slice(pt, 90, 120, 24, 146)} fill={DISC.SUN} opacity={0.28} />
              <Coin id="SUN" at={pt(105, 98)} r={20} color={DISC.SUN} />
              <text y={110} fontSize={16} fontWeight={700} fill="#EEF0FA"><tspan x={152} dy={0}>Her Sun is</tspan><tspan x={152} dy={20}>somewhere here</tspan></text>
            </g>
          ) : null}
          {v > 0.01 ? (
            <g opacity={f(v)}>
              {CUSPS.slice(1).map((c, n) => { const [x, y] = pt(c + houseWidth(n + 1) / 2, 54); return <g key={c}><path d={`M${pt(c, 36).join(' ')}L${pt(c, 146).join(' ')}`} stroke="#59639F" /><text x={x} y={f(y + 5)} textAnchor="middle" fontSize={14} fill="#C3CBFF">{n + 1}</text></g> })}
              {Object.entries(FRIDA.place).map(([id, [lon, r]]) => <Coin key={id} id={id} at={pt(lon, r + 8)} r={15} color={DISC[id]} />)}
              <circle cx={pt(ASC, 146)[0]} cy={180} r={8} fill={DISC.RISING} stroke="#0F1328" strokeWidth={2} />
              <text x={42} y={207} fontSize={15} fontWeight={700} fill={DISC.RISING} stroke="#141935" strokeWidth={5} paintOrder="stroke">Rising</text>
            </g>
          ) : null}
        </svg>
      </div>
      <dl className="chrows">{ROWS.map(r => <div key={r[0]} className={r[i + 1] === 'can\u2019t know' || r[i + 1] === 'not in it' ? 'no' : undefined}><dt>{r[0]}</dt><dd>{r[i + 1]}</dd></div>)}</dl>
    </section>
  )
}
