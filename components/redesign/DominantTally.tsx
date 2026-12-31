import { useState } from 'react'
import Link from 'next/link'
import { DISC } from '@/lib/redesign/astro'
import { useGlide } from '@/lib/redesign/use-glide'
import { POINTS, RULES, blocks, total } from '@/lib/dominant'
import { Coin } from './SkyParts'

// Lesson 22's picture (owner 12/31, version A of three): Madonna's planets scored one rule at a time. Each point is a block that
// drops onto its planet's pile; `k` is the rule reached, so a block shows once `k` has passed its rule.
const SAY: [string, string][] = [
  ['Who rules the rising sign?', 'Virgo was rising when Madonna was born, and Mercury rules Virgo. That makes Mercury her chart ruler: 3 points.'],
  ['Who is near an angle?', 'Mercury and the Moon are both within 5 degrees of her Ascendant, the point rising in the east: 3 points each.'],
  ['Who is in a strong sign?', 'Mercury is at home in Virgo, and the Sun is at home in Leo: 2 points each.'],
  ['Who rules the Sun and Moon signs?', 'Her Sun is in Leo, ruled by the Sun. Her Moon is in Virgo, ruled by Mercury: 1 point each.'],
  ['Mercury leads, 11 to 5', 'Each close aspect adds 1 point, so every planet gets something. She\u2019s a Leo Sun, and the Sun comes in second.'],
]
const H = 17, BASE = 212
const name = (id: string) => id[0] + id.slice(1).toLowerCase()

export default function DominantTally() {
  const [at, setAt] = useState(0), [k, glide] = useGlide(0), done = at === 4
  const go = (i: number) => { setAt(i); glide(i) }
  return (
    <section className="dsky mrsky stsky dmsky" aria-label="One chart’s planets, scored one rule at a time">
      <p className="dslead"><Link className="tlink" href="/celebrity-birth-charts/madonna">Madonna</Link> is a Leo Sun. Which planet leads her chart? Tap through the five rules and watch the points add up.</p>
      <div className="mrctl">
        <div className="hsseg" role="group" aria-label="The five rules">
          {RULES.map((r, i) => <button key={r} type="button" className={i < at ? 'done' : undefined} aria-pressed={i === at} onClick={() => go(i)}>{r}</button>)}
        </div>
      </div>
      <div className="dspic">
        <svg viewBox="0 0 360 248" role="img" fontFamily="inherit" aria-label={`Points after ${at + 1} of 5 rules: ${POINTS.filter(([, p]) => total(p, at)).map(([id, p]) => `${name(id)} ${total(p, at)}`).join(', ')}`}>
          {POINTS.map(([id, p], c) => {
            const x = 18 + c * 36, n = total(p, at), lead = done && id === 'MERCURY'
            return (
              <g key={id}>
                {blocks(p).map((rule, i) => {
                  const on = Math.min(1, Math.max(0, k - rule + 1))
                  return on > 0 && <rect key={i} x={x - 14} y={BASE - (i + 1) * H - (1 - on) * 26} width={28} height={H - 2.5} rx={4.5} fill={DISC[id]} opacity={on * (done || rule === at ? 1 : 0.45)} />
                })}
                {n > 0 && <text x={x} y={BASE - n * H - 7} textAnchor="middle" fontSize={lead ? 22 : 16} fontWeight={700} fill={lead ? DISC[id] : '#A3AACB'}>{n}</text>}
                <Coin id={id} at={[x, BASE + 18]} r={14} color={DISC[id]} />
              </g>
            )
          })}
        </svg>
      </div>
      <div className="srcap" aria-live="polite" style={{ ['--k' as string]: done ? DISC.MERCURY : 'var(--fg)' }}>
        <b>{SAY[at][0]}</b><p>{SAY[at][1]}</p>
        <button type="button" className="btn" onClick={() => go(done ? 0 : at + 1)}>{done ? 'Start over' : 'Next rule'}</button>
      </div>
      <ul className="stfive" aria-label="The ten planets, left to right">{POINTS.map(([id]) => <li key={id}><svg viewBox="0 0 28 28" aria-hidden="true"><Coin id={id} at={[14, 14]} r={14} color={DISC[id]} /></svg>{name(id)}</li>)}</ul>
    </section>
  )
}
