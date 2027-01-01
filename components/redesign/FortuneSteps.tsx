import { useState } from 'react'
import Link from 'next/link'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { CREAM, CUSPS, FORTUNE, GAP, INK, MOON, R0, R1, RISE, RISING, SUN, SYMBOL, arc, at, houseOf, pie, signOf, slice } from '@/lib/fortune'
import { Coin, Glyph } from './SkyParts'

// Lesson 32's picture (version A of three, 1/1): measure from the Sun to the Moon, move that distance to the rising degree, read where it
// ends. It moves only on a tap; the first state is in the page's HTML.
const HOUSE = houseOf(FORTUNE), SIGN = signOf(FORTUNE), COLOR = GROUP_COLOR[ELEMENT_OF[SIGN]], DEG = Math.round(GAP)
const STEPS = [
  { name: 'Measure', title: `${DEG} degrees from Sun to Moon`, text: 'Start at her Sun and count forward through the signs until you reach her Moon.' },
  { name: 'Move it', title: `${DEG} degrees from her Rising`, text: 'Now count the same distance from her rising degree. Where you stop is her Part of Fortune.' },
  { name: 'Read it', title: 'Taurus, in the 2nd house', text: 'Taurus is how: steady, patient building. The 2nd house is where: what she has and what she values.' },
]

export default function FortuneSteps() {
  const [step, setStep] = useState(0), [k, glide] = useGlide(0), now = STEPS[step]
  const go = (i: number) => { setStep(i); glide(i ? 1 : 0) }
  const from = SUN + (RISE - SUN) * k, r = 112 - 34 * k, read = step === 2, p = at(FORTUNE, read ? 112 : 78)
  return (
    <section className="dsky mrsky fosky" aria-label="How the Part of Fortune is found">
      <p className="dslead">It&rsquo;s read as the place where things come more easily, and you find it by measuring. Try it in <Link className="tlink" href="/celebrity-birth-charts/simone-biles">Simone Biles</Link>&rsquo;s chart.</p>
      <div className="mrctl">
        <div className="hsseg" role="group" aria-label="Steps">
          {STEPS.map((s, i) => <button key={s.name} type="button" aria-pressed={i === step} onClick={() => go(i)}>{i + 1}. {s.name}</button>)}
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`Simone Biles\u2019s chart. ${now.title}.`}>
          <circle cx={180} cy={180} r={R1} fill="#252C58" />
          <circle cx={180} cy={180} r={R0} fill="#141935" />
          {SIGN_NAMES.map((s, i) => {
            const on = read && s === SIGN, [x, y] = at(i * 30 + 15, (R0 + R1) / 2)
            return <g key={s}><path d={slice(i * 30, 30, R0, R1)} fill={on ? COLOR : '#252C58'} stroke="#0F1328" strokeWidth={2} /><Glyph id={s} x={x} y={y} s={on ? 25 : 20} color={on ? INK : '#A3AACB'} /></g>
          })}
          {read ? CUSPS.slice(1).map((c, i) => {
            const h = i + 1, w = (CUSPS[h % 12 + 1] - c + 360) % 360, on = h === HOUSE, [x, y] = at(c + w / 2, 62)
            return <g key={h}><path d={slice(c, w, 46, R0)} fill={on ? RISING : '#141935'} fillOpacity={on ? 0.34 : 1} stroke="#59639F" /><text x={x} y={y + 5} textAnchor="middle" fontSize={on ? 18 : 14} fontWeight={on ? 700 : 400} fill={on ? '#EEF0FA' : '#A3AACB'}>{h}</text></g>
          }) : <>
            {k > 0 ? <path d={arc(SUN, GAP, 112)} fill="none" stroke="#8791CF" strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" /> : null}
            <path d={pie(from, GAP, r)} fill={CREAM} fillOpacity={0.22} />
            <path d={arc(from, GAP, r)} fill="none" stroke={CREAM} strokeWidth={4} />
            <text x={at(from + GAP / 2, r * 0.58)[0]} y={at(from + GAP / 2, r * 0.58)[1] + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill={CREAM}>{DEG}&deg;</text>
            <Coin id="SUN" at={at(SUN, 112)} r={18} color={DISC.SUN} />
            <Coin id="MOON" at={at(MOON, 112)} r={18} color={DISC.MOON} />
          </>}
          <path d={`M4 180H${180 - (read ? 46 : 0)}`} stroke={RISING} strokeWidth={2} />
          <circle cx={at(RISE, R0)[0]} cy={180} r={8} fill={RISING} stroke="#141935" strokeWidth={2} />
          <text x={52} y={165} fontSize={16} fontWeight={700} fill={RISING} stroke="#141935" strokeWidth={5} paintOrder="stroke">Rising</text>
          {step && k > 0.98 ? <g transform={`translate(${p[0]} ${p[1]})`}><circle r={19} fill={CREAM} stroke="#141935" strokeWidth={2} /><svg x={-14} y={-14} width={28} height={28} viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round"><path d={SYMBOL} /></svg></g> : null}
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: step ? CREAM : 'var(--fg)' }}><b>{now.title}</b><p>{now.text}</p></div>
    </section>
  )
}
