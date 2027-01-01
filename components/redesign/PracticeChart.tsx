import { useRef, useState } from 'react'
import Link from 'next/link'
import { ASKS, SKIES, SWIFT_MOON, between } from '@/lib/practice-basics'
import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { DARK, LAVENDER, around, f, slice } from '@/lib/timing-sky'
import { Coin, Glyph, SignBand } from './SkyParts'

// Lesson 12 (1/1/2027, version A of three): read the Big Three off real charts, one question at a time. Only the Sun, the Moon,
// and the rising sign are drawn, because planets and houses come in Level 2. The note takes the place of the buttons.
export default function PracticeChart() {
  const [i, setI] = useState(0), [missed, setMissed] = useState<number[]>([]), [done, setDone] = useState(false)
  const [k, glide, jump] = useGlide(1), from = useRef(SKIES.zendaya), head = useRef<HTMLParagraphElement>(null), next = useRef<HTMLButtonElement>(null)
  const over = i === ASKS.length, q = ASKS[Math.min(i, ASKS.length - 1)], answered = done || over
  const to = SKIES[answered && q.then ? q.then : q.sky], sky = between(from.current, to, k), pt = around(sky.turn, 180)
  const turnFrom = (s: typeof to) => { from.current = s; jump(0); glide(1) }
  const pick = (n: number) => {
    if (n !== q.right) { setMissed(m => m.includes(n) ? m : [...m, n]); return }
    if (q.then) turnFrom(SKIES[q.sky])
    setDone(true); setTimeout(() => next.current?.focus({ preventScroll: true }))
  }
  const go = (n: number) => {
    const now = SKIES[ASKS[Math.min(n, ASKS.length - 1)].sky]
    if (now !== to) turnFrom(to)
    setI(n); setMissed([]); setDone(false); setTimeout(() => head.current?.focus({ preventScroll: true }))
  }
  const last = missed[missed.length - 1], lit = answered ? q.shows : q.lit ?? []
  const label = (lon: number, r: number) => { const [x, y] = pt(lon, r); return pt(lon, r - 32 - 14 * Math.abs(x - 180) / Math.hypot(x - 180, y - 180)) }
  return (
    <section className="dsky mrsky pbsky" aria-label="Practice questions">
      <div className="mrctl">
        <div className="pbdots"><span>{over ? 'Finished' : `${i + 1} of ${ASKS.length}`}</span>{ASKS.map((_, n) => <i key={n} className={n < i || (n === i && done) ? 'on' : n === i ? 'now' : undefined} />)}</div>
        <p className="pbask" ref={head} tabIndex={-1}>{over ? 'That\u2019s all seven.' : q.ask}</p>
      </div>
      <div className="srcap">
        {over ? (
          <><p>Now try the top of your own chart.</p><div className="pbend"><Link className="btn" href="/birth-chart">Make my chart</Link><button type="button" className="more" onClick={() => go(0)}>Start over</button></div></>
        ) : done ? null : (
          <div className="pbpicks" role="group" aria-label="Answers">{q.picks.map((p, n) => <button key={p} type="button" aria-disabled={missed.includes(n)} className={missed.includes(n) ? 'no' : undefined} onClick={() => pick(n)}>{p}</button>)}</div>
        )}
        {over ? null : (
          <div aria-live="polite">{done
            ? <><b>{q.title}</b><p>{q.why}</p></>
            : <p className="pbhint">{last === undefined ? q.hint ?? 'Tap an answer.' : `Not ${q.picks[last]}. ${q.miss[last]}`}</p>}</div>
        )}
        {done && !over ? <button type="button" className="btn pbnext" ref={next} onClick={() => go(i + 1)}>{i + 1 === ASKS.length ? 'Finish' : 'Next'}</button> : null}
      </div>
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
      <details className="pbkey"><summary>Show me the twelve symbols</summary>
        <ul>{SIGN_NAMES.map(n => <li key={n}><svg viewBox="0 0 24 24" aria-hidden="true"><Glyph id={n} x={12} y={12} s={24} color={GROUP_COLOR[ELEMENT_OF[n]]} /></svg>{n}</li>)}</ul>
      </details>
    </section>
  )
}
