import { ASC, ASKS, CUSPS, RETRO, SPOTS } from '@/lib/practice-deeper'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { DARK, LAVENDER, around, mod, nameOf, slice } from '@/lib/timing-sky'
import { PracticeQuiz, useQuiz } from './PracticeQuiz'
import { Coin, Glyph, SignBand } from './SkyParts'

// Lesson 34's picture: Madonna's ten planets at their true places. The ring shows her signs, or her houses when the question is about houses.
const pt = around(ASC, 180), DEPTH = [120, 88, 56], HOUSE = '#9AA8FF'
const endOf = (h: number) => CUSPS[h % 12]

export default function PracticeDeeperChart() {
  const quiz = useQuiz(ASKS), q = ASKS[quiz.at], look = quiz.answered ? q.after : q.before
  const houses = q.ring === 'houses', on = (id: string) => !look.planets || look.planets.includes(id)
  return (
    <PracticeQuiz quiz={quiz} className="pdsky" end="Now try the same on your own chart.">
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`Madonna\u2019s chart, with a ring of ${houses ? 'houses' : 'signs'} around ten planets${look.planets ? `. Lit: ${look.planets.map(nameOf).join(', ')}` : ''}.`}>
          {houses ? <><circle cx={180} cy={180} r={178} fill="#252C58" /><circle cx={180} cy={180} r={146} fill="#141935" /></> : <SignBand pt={pt} size={25} />}
          {look.signs?.map(s => { const c = quiz.answered ? GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[s]]] : LAVENDER, [x, y] = pt(s * 30 + 15, 162); return <g key={s}><path d={slice(pt, s * 30, s * 30 + 30, 30, 146)} fill={c} fillOpacity={0.16} /><path d={slice(pt, s * 30, s * 30 + 30, 146, 178)} fill={c} stroke="#0F1328" strokeWidth={2} /><Glyph id={SIGN_NAMES[s]} x={x} y={y} s={28} color={DARK} /></g> })}
          {look.house ? <path d={slice(pt, CUSPS[look.house - 1], endOf(look.house), 30, 178)} fill={HOUSE} fillOpacity={0.3} /> : null}
          {(houses ? CUSPS : SIGN_NAMES.map((_, s) => s * 30)).map(l => <path key={l} d={`M${pt(l, 30).join(' ')}L${pt(l, houses ? 178 : 146).join(' ')}`} stroke="#3A437C" strokeWidth={1.5} />)}
          {houses ? CUSPS.map((c, h) => { const [x, y] = pt(c + mod(endOf(h + 1) - c) / 2, 162), lit = look.house === h + 1; return <text key={h} x={x} y={y + 7} textAnchor="middle" fontSize={lit ? 21 : 19} fontWeight={700} fill={lit ? '#FFFFFF' : LAVENDER}>{h + 1}</text> }) : null}
          {look.across ? <path d={`M${pt(45, 102).join(' ')}L${pt(225, 146).join(' ')}`} stroke={LAVENDER} strokeWidth={3} strokeDasharray="2 8" strokeLinecap="round" /> : null}
          <path d={`M34 180H150`} stroke={DISC.RISING} strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" /><circle cx={34} cy={180} r={9} fill={DISC.RISING} stroke="#0F1328" strokeWidth={2} /><text x={52} y={228} fontSize={17} fontWeight={700} fill={DISC.RISING}>Rising</text>
          {SPOTS.map(([id, lon, , d]) => {
            const [x, y] = pt(lon, DEPTH[d])
            return <g key={id}><circle cx={x} cy={y} r={16.5} fill="#141935" /><g opacity={on(id) ? 1 : 0.38}><Coin id={id} at={[x, y]} r={15} color={DISC[id]} />{RETRO.includes(id) ? <><circle cx={x + 13} cy={y + 12} r={8.5} fill="#0F1328" stroke={DISC[id]} strokeWidth={1.5} /><text x={x + 13} y={y + 16.5} textAnchor="middle" fontSize={13} fontWeight={700} fill="#FFFFFF">R</text></> : null}</g></g>
          })}
        </svg>
      </div>
      <ul className="stfive" aria-label="The ten planets">{SPOTS.map(([id]) => <li key={id} className={on(id) ? undefined : 'dim'}><svg viewBox="0 0 28 28" aria-hidden="true"><Coin id={id} at={[14, 14]} r={14} color={DISC[id]} /></svg>{nameOf(id)}</li>)}</ul>
    </PracticeQuiz>
  )
}
