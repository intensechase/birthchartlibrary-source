import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES, ordinal } from '@/lib/redesign/astro'
import { EXAMPLE, interceptWheel, signOf, skipped, starts } from '@/lib/intercepted'

// Lesson 28's picture (owner 12/30, version A of three): go around the twelve houses and mark the sign each one starts in. Two signs
// are left over. It opens on the answer, so it reads without a script; the button runs the check, and a second tap skips to the end.
const GONE = skipped(EXAMPLE)
export default function SkippedSigns() {
  const [n, setN] = useState(12)   // houses checked so far
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])
  function check() {
    clearInterval(timer.current)
    if (n < 12 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(12); return }
    let at = 1
    setN(1)
    timer.current = setInterval(() => { at++; setN(at); if (at >= 12) clearInterval(timer.current) }, 300)
  }
  const done = n === 12, now = signOf(EXAMPLE[n]), count = starts(EXAMPLE, n)
  return (
    <section className="dsky mrsky sksky" aria-label="Which signs no house starts in">
      <p className="dslead">Every house starts in a sign. Go around all twelve in this chart, and two signs get skipped.</p>
      <div className="mrctl"><button type="button" className="btn" onClick={check}>{done ? 'Check all twelve' : 'Skip to the end'}</button></div>
      <div className="dspic">
        <svg viewBox="0 0 360 360" role="img" fontFamily="inherit" aria-label={done ? 'A chart with Taurus inside the 1st house and Scorpio inside the 7th' : `The ${ordinal(n)} house starts in ${SIGN_NAMES[now]}`} dangerouslySetInnerHTML={{ __html: interceptWheel(EXAMPLE, done ? GONE : [now], n, done) }} />
        <p className="srkey">Each dot is a cusp, the line where a house starts.</p>
      </div>
      <div className="dsside">
        <ul className="sktiles">
          {SIGN_NAMES.map((s, i) => (
            <li key={s} className={count[i] ? 'on' : done ? 'none' : undefined} style={{ '--k': GROUP_COLOR[ELEMENT_OF[s]] } as CSSProperties}>
              <svg viewBox="0 0 24 24" role="img" aria-label={s} fill="none" stroke="#12162E" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round"><use href={`/icons.svg?v=2#${s.toLowerCase()}`} /></svg>
              {count[i] > 1 ? `${count[i]} houses` : count[i] ? '1 house' : done ? 'none' : '\u00a0'}
            </li>
          ))}
        </ul>
        <div className="srcap">
          {done
            ? <p><b>Taurus and Scorpio are intercepted</b>No house starts in them. Taurus sits inside the 1st house, and Scorpio inside the 7th. Gemini and Sagittarius start two houses each.</p>
            : <p><b>{ordinal(n)} house</b>Starts in {SIGN_NAMES[now]}.</p>}
        </div>
      </div>
    </section>
  )
}
