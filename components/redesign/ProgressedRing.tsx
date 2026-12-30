import { useRef, useState } from 'react'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { MOVERS, OLDEST, around, atAge, dayFor, mod, movedText, nameOf, theName } from '@/lib/timing-sky'
import { Coin, SignBand } from './SkyParts'

// Lesson 42's picture (owner 12/30, version A of three): one day after birth stands for one year. Pick a planet and slide through the ages.
export default function ProgressedRing() {
  const [p, setP] = useState('SUN'), [at, glide, jump] = useGlide(30), goal = useRef(30), age = Math.round(at)
  const home = atAge(p, 0), lon = atAge(p, at), pt = around(home), color = DISC[p], gone = Math.max(0, lon - home), sign = Math.floor(mod(lon) / 30), name = SIGN_NAMES[sign]
  const pick = (q: string) => { if (q === p) return; setP(q); goal.current = goal.current || 30; jump(0); glide(goal.current) }
  const start = pt(home, 122), here = pt(lon, 122), title = age ? `Age ${age}` : 'Birth'
  return (
    <section className="dsky mrsky lfsky tmsky" aria-label="A progressed planet through a life">
      <p className="dslead">Each day after birth stands for a year of life. Pick a planet and slide through the years to see how far it gets.</p>
      <div className="mrctl">
        <div className="lfages tmfive">{MOVERS.map(q => <button key={q} type="button" aria-pressed={q === p} style={{ ['--k' as string]: DISC[q] }} onClick={() => pick(q)}>{nameOf(q)}</button>)}</div>
        <div className="dsclock"><b>{title}</b><small>the sky on {dayFor(age)}, 1990</small></div>
        <div className="dsbar">
          <i className="track" />
          <input type="range" min={0} max={OLDEST} step={1} value={age} aria-label="Age" aria-valuetext={`${title}, the sky on ${dayFor(age)}, 1990`} onChange={e => { goal.current = Number(e.target.value); jump(goal.current) }} />
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`${title}: progressed ${nameOf(p)} is in ${name}`}>
          <SignBand pt={pt} lit={sign} color={GROUP_COLOR[ELEMENT_OF[name]]} />
          {Array.from({ length: Math.floor(gone / 360) + 1 }, (_, l) => {
            const r = 122 - l * 20, w = Math.min(360, gone - l * 360)
            if (w < 1) return null
            return w > 359 ? <circle key={l} cx={180} cy={180} r={r} fill="none" stroke={color} strokeWidth={6} opacity={0.6} />
              : <path key={l} d={`M${pt(home, r).join(' ')}A${r} ${r} 0 ${w > 180 ? 1 : 0} 0 ${pt(home + w, r).join(' ')}`} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" />
          })}
          <circle cx={start[0]} cy={start[1]} r={22} fill="none" stroke="#EEF0FA" strokeWidth={2.5} strokeDasharray="4 4" />
          <Coin id={p} at={here} r={17} color={color} />
          <text x={180} y={182} textAnchor="middle" fontSize={34} fontWeight={700} fill="#EEF0FA">{age}</text>
          <text x={180} y={204} textAnchor="middle" fontSize={15} fill="#A3AACB">{age === 1 ? 'day = 1 year' : `days = ${age} years`}</text>
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: color }}>
        <b>{theName(p).replace(/^t/, 'T')} in {name}</b>
        <p>{movedText(p, age)}{age && p === 'MOON' ? ' No other planet moves this fast.' : ''}</p>
      </div>
    </section>
  )
}
