import { useRef } from 'react'
import { ASKS, SKIES, SWIFT_MOON, between } from '@/lib/practice-basics'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { DARK, LAVENDER, around, f, slice } from '@/lib/timing-sky'
import { PracticeQuiz, useQuiz } from './PracticeQuiz'
import { Coin, Glyph, SignBand } from './SkyParts'

// Lesson 12 (1/1/2027, version A of three): read the Big Three off real charts, one question at a time. Only the Sun, the Moon,
// and the rising sign are drawn, because planets and houses come in Level 2. The note takes the place of the buttons.
export default function PracticeChart() {
  const [k, glide, jump] = useGlide(1), from = useRef(SKIES.zendaya)
  const at = (i: number, answered: boolean) => { const q = ASKS[Math.min(i, ASKS.length - 1)]; return SKIES[answered && q.then ? q.then : q.sky] }
  const quiz = useQuiz(ASKS, (was, now) => {
    const a = at(was.i, was.done || was.i === ASKS.length)
    if (a !== at(now.i, now.done)) { from.current = a; jump(0); glide(1) }
  })
  const q = ASKS[quiz.at], { answered } = quiz, to = at(quiz.i, answered), sky = between(from.current, to, k), pt = around(sky.turn, 180)
  const lit = answered ? q.shows : q.lit ?? []
  const label = (lon: number, r: number) => { const [x, y] = pt(lon, r); return pt(lon, r - 32 - 14 * Math.abs(x - 180) / Math.hypot(x - 180, y - 180)) }
  return (
    <PracticeQuiz quiz={quiz} end="Now try the top of your own chart.">
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`${q.who}\u2019s chart, showing only the Sun${to.moon === null ? '' : ', the Moon, and the rising sign'}.`}>
          <SignBand pt={pt} size={25} />
          {lit.map(s => { const [x, y] = pt(s * 30 + 15, 162), name = SIGN_NAMES[s]; return <g key={s}><path d={slice(pt, s * 30, s * 30 + 30, 146, 178)} fill={answered ? GROUP_COLOR[ELEMENT_OF[name]] : LAVENDER} stroke="#0F1328" strokeWidth={2} /><Glyph id={name} x={x} y={y} s={28} color={DARK} /></g> })}
          {to.asc !== null ? <><path d={`M180 180L${pt(sky.turn, 146).join(' ')}`} stroke={DISC.RISING} strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" /><circle cx={34} cy={180} r={9} fill={DISC.RISING} stroke="#0F1328" strokeWidth={2} /><text x={52} y={206} fontSize={17} fontWeight={700} fill={DISC.RISING}>Rising</text></> : null}
          {([['SUN', sky.sun], ['MOON', sky.moon]] as [string, number | null][]).map(([id, lon]) => {
            if (lon === null) return null
            const [x, y] = label(lon, 112)
            return <g key={id}><Coin id={id} at={pt(lon, 112)} r={21} color={DISC[id]} /><text x={x} y={f(y + 6)} textAnchor="middle" fontSize={17} fontWeight={700} fill={DISC[id]}>{id === 'SUN' ? 'Sun' : 'Moon'}</text></g>
          })}
          {to.moon === null && answered ? (
            <g opacity={k}><path d={slice(pt, SWIFT_MOON.from, SWIFT_MOON.to, 98, 142)} fill={DISC.MOON} stroke="#0F1328" strokeWidth={2} /><text textAnchor="middle" fontSize={17} fontWeight={700} fill={DISC.MOON}><tspan x={pt(95, 62)[0]} y={pt(95, 62)[1] - 4}>Her Moon is</tspan><tspan x={pt(95, 62)[0]} dy={21}>in here</tspan></text></g>
          ) : null}
        </svg>
      </div>
    </PracticeQuiz>
  )
}
