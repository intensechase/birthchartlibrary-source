import { useRef } from 'react'
import { ordinal } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { GOLD, HOUSE_LINES, LAST_RETURN, houseWheel, risingAt, startsAt } from '@/lib/timing-sky'
import { RETURNS } from '@/lib/timing-tables'

// Lesson 44's picture (owner 12/30, version A of three): the Sun comes back to the same degree every birthday, and the houses
// have turned, so it lands in a different one. Opens on 25. Cast for her birthplace.
export default function ReturnHouses() {
  const [v, glide, jump] = useGlide(25), goal = useRef(25), n = Math.round(v), cu = startsAt(v), [day, time, , house] = RETURNS[n]
  // Counts from where it is headed, so quick taps are never lost.
  const step = (by: number) => { goal.current = Math.min(LAST_RETURN, Math.max(0, goal.current + by)); glide(goal.current) }
  const lit = v === n ? house : Array.from({ length: 12 }, (_, i) => i + 1).find(h => (103.38 - cu[h] + 360) % 360 < (cu[h % 12 + 1] - cu[h] + 360) % 360) ?? house
  const title = n ? `Turning ${n}` : 'The day she was born', when = `July ${day}, ${1907 + n}, ${time}`, rising = risingAt(startsAt(n))
  return (
    <section className="dsky mrsky lfsky tmsky" aria-label="Frida Kahlo&rsquo;s solar returns, one for each birthday">
      <p className="dslead">Each year the Sun comes back to the same degree, but the houses have turned. Step through Frida Kahlo&rsquo;s birthdays.</p>
      <div className="mrctl">
        <div className="tmstep">
          <button type="button" aria-label="Previous birthday" disabled={n === 0} onClick={() => step(-1)}>&lsaquo;</button>
          <div><b>{title}</b><small>{when}</small></div>
          <button type="button" aria-label="Next birthday" disabled={n === LAST_RETURN} onClick={() => step(1)}>&rsaquo;</button>
        </div>
        <div className="dsbar">
          <i className="track" />
          <input type="range" min={0} max={LAST_RETURN} step={1} value={n} aria-label="Birthday" aria-valuetext={`${title}, Sun in the ${ordinal(house)} house`} onChange={e => { goal.current = Number(e.target.value); jump(goal.current) }} />
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="20 34 320 292" role="img" fontFamily="inherit" aria-label={`${title}: the Sun is in the ${ordinal(house)} house`} dangerouslySetInnerHTML={{ __html: houseWheel(cu, lit) }} />
        <p className="tmkey">The line across is the horizon. The numbers are the houses. Each chart is cast for Coyoac&aacute;n, where she was born.</p>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: GOLD }}>
        <b>Sun in the {ordinal(house)} house</b>
        <p>{n ? `Astrologers read this as a year about ${HOUSE_LINES[house]}. ${rising} is rising.` : 'This is her birth chart, with Leo rising. Step forward and watch the Sun change houses.'}</p>
      </div>
    </section>
  )
}
