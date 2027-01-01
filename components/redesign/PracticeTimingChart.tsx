import { ASC, ASKS, BIRTHDAY, BORN, CROSSED, PATH, pathAt, placeOf } from '@/lib/practice-timing'
import { HARD } from '@/lib/life-cycle'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { DARK, LAVENDER, around, f, nameOf, slice } from '@/lib/timing-sky'
import { PracticeQuiz, useQuiz } from './PracticeQuiz'
import { Coin, Glyph, SignBand } from './SkyParts'

// Lesson 47's picture: one planet moving away from Tom Hanks's birth spot and back. Two questions swap the ring for a close-up of Saturn's path in 1985,
// because its three crossings are only a few degrees apart.
const pt = around(ASC, 180), R = 110
const x = (day: number) => f(16 + day / 364 * 328), y = (lon: number) => f(190 - (lon - BORN.SATURN) * 17)
const LINE = PATH.map((l, i) => `${x(i * 7)} ${y(l)}`).join('L'), TOP = 20, FOOT = 300

function Close({ ask, answered }: { ask: 'crossings' | 'birthday'; answered: boolean }) {
  const bday = ask === 'birthday', by = y(pathAt(BIRTHDAY)), bx = x(BIRTHDAY)
  return (
    <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`Saturn\u2019s path in 1985 as a curve. It crosses the line for his birth spot in January going up, in April coming down, and in October going up.${bday ? ' On July 9 it is below the line.' : ''}`}>
      <rect x={0} y={0} width={360} height={340} rx={20} fill="#141935" />
      {[0, 90, 181, 273].map((d, i) => <g key={d}><path d={`M${x(d)} ${TOP}V${FOOT}`} stroke="#2E3663" strokeWidth={1.5} /><text x={f(x(d) + (i ? 0 : 2))} y={324} textAnchor={i ? 'middle' : 'start'} fontSize={16} fill={LAVENDER}>{['Jan', 'Apr', 'Jul', 'Oct'][i]}</text></g>)}
      <path d={`M0 ${y(BORN.SATURN)}H360`} stroke="#EEF0FA" strokeWidth={2.5} strokeDasharray="7 6" />
      <text x={196} y={178} textAnchor="middle" fontSize={17} fontWeight={700} fill="#EEF0FA">His birth spot</text>
      <path d={`M${LINE}`} fill="none" stroke={DISC.SATURN} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
      {bday ? <>
        <path d={`M${bx} ${y(BORN.SATURN)}V${FOOT}`} stroke={LAVENDER} strokeWidth={2.5} strokeDasharray="2 7" strokeLinecap="round" />
        <text x={bx} y={by + 52} textAnchor="middle" fontSize={17} fontWeight={700} fill={LAVENDER} stroke="#141935" strokeWidth={6} paintOrder="stroke">July 9</text>
        {answered ? <Coin id="SATURN" at={[bx, by]} r={17} color={DISC.SATURN} /> : null}
      </> : answered ? CROSSED.map((d, i) => <g key={d}><Coin id="SATURN" at={[x(d), y(BORN.SATURN)]} r={15} color={DISC.SATURN} /><text x={[50, 101, 293][i]} y={224} textAnchor="middle" fontSize={22} fontWeight={700} fill="#EEF0FA" stroke="#141935" strokeWidth={5} paintOrder="stroke">{i + 1}</text></g>) : null}
    </svg>
  )
}

export default function PracticeTimingChart() {
  const look = (i: number, answered: boolean) => { const q = ASKS[Math.min(i, ASKS.length - 1)]; return answered || i >= ASKS.length ? q.after : q.before }
  const [gone, glide, jump] = useGlide(0)
  const quiz = useQuiz(ASKS, (was, now) => {
    const a = look(was.i, was.done), b = look(now.i, now.done)
    // A new planet, or a fresh start from birth, begins where it belongs; otherwise it slides on from where it is.
    if (a.planet !== b.planet || b.gone === 0) jump(b.gone)
    else if (a.gone !== b.gone) glide(b.gone)
  })
  const q = ASKS[quiz.at], now = look(quiz.i, quiz.answered), home = BORN[now.planet], color = DISC[now.planet], lon = placeOf(now.planet, gone)
  const laps = Math.floor(gone / 360 + 0.001), part = gone / 360 - laps, [hx, hy] = pt(home, R), [px, py] = pt(lon, R)
  const name = now.sign === undefined ? '' : SIGN_NAMES[now.sign], [gx, gy] = pt((now.sign ?? 0) * 30 + 15, 162)
  return (
    <PracticeQuiz quiz={quiz} className="ptsky" end="Now find your own dates." go={{ href: '/calculators/saturn-return', label: 'Find my Saturn return' }}>
      <div className="dspic">
        {q.graph ? <Close ask={q.graph} answered={quiz.answered} /> : (
          <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={`${nameOf(now.planet)} on a ring of the twelve signs, ${now.across ? 'straight across from' : 'with'} a dashed circle where it was at Tom Hanks\u2019s birth.${name ? ` Lit: ${name}.` : ''} In the middle: ${now.mid.join(', ')}.`}>
            <SignBand pt={pt} size={25} />
            {name ? <><path d={slice(pt, now.sign! * 30, now.sign! * 30 + 30, 146, 178)} fill={GROUP_COLOR[ELEMENT_OF[name]]} stroke="#0F1328" strokeWidth={2} /><Glyph id={name} x={gx} y={gy} s={28} color={DARK} /></> : null}
            {Array.from({ length: laps + 1 }, (_, l) => {
              const r = 76 - l * 10, w = l < laps ? 1 : part
              // Only whole trips leave a trail; a short one is a stray dash.
              if (w < 0.004 || now.gone < 360) return null
              return w === 1 ? <circle key={l} cx={180} cy={180} r={r} fill="none" stroke={color} strokeWidth={5} />
                : <path key={l} d={`M${pt(home, r).join(' ')}A${r} ${r} 0 ${w > 0.5 ? 1 : 0} 0 ${pt(home + w * 360, r).join(' ')}`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
            })}
            {now.across && Math.abs(part - 0.5) < 0.01 ? [['#141935', 11, undefined], [HARD, 4, '8 5']].map(([c, w, dash]) => <path key={w} d={`M${hx} ${hy}L${pt(home, 46).join(' ')}M${px} ${py}L${pt(lon, 46).join(' ')}`} stroke={c as string} strokeWidth={w} strokeDasharray={dash} />) : null}
            <circle cx={hx} cy={hy} r={25} fill="#141935" stroke="#EEF0FA" strokeWidth={2.5} strokeDasharray="4 4" />
            {part > 0.06 && part < 0.94 ? <text x={hx} y={hy + 5} textAnchor="middle" fontSize={15} fill="#EEF0FA">Birth</text> : null}
            <Coin id={now.planet} at={[px, py]} r={19} color={color} />
            <text x={180} y={180} textAnchor="middle" fontSize={24} fontWeight={700} fill="#EEF0FA">{now.mid[0]}</text><text x={180} y={201} textAnchor="middle" fontSize={15} fill={LAVENDER}>{now.mid[1]}</text>
          </svg>
        )}
      </div>
      <p className="ptkey">{q.graph ? 'Up is forward. Down is backing up.' : <>The dashed circle is where {now.planet === 'SUN' ? 'the Sun' : 'Saturn'} was at his birth.</>}</p>
    </PracticeQuiz>
  )
}
