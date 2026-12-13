import Link from 'next/link'
import type { ReactNode } from 'react'
import type { SynastryAspect } from '@/lib/swisseph/synastry'
import type { HouseOverlay } from '@/lib/swisseph/overlays'
import { DISC, BODY_ICON } from '@/lib/redesign/astro'
import { POINT_NAME, isRange, tierText, type SynastryScore } from '@/lib/swisseph/synastry-score'
import { lines, poss } from '@/components/SynastryScoreCard'
import { Face, SignChip } from '@/components/redesign/HomePage'
import { LearnHero, Facts, Fold } from '@/components/redesign/Learn'
import { AdbCredit } from '@/components/AdbCredit'
import { shortNames } from '@/lib/short-name'

// Two charts compared (stage 'compare'): the celebrity compare pages and the
// synastry calculator result. Who the two are, the match letter with Ease and
// Spark, what helps and strains most, then each aspect with its text.
// The reader's own chart on the calculator result; the text then says "you" and "your".
export const YOU = 'You'
const withYou = (a: string, b: string) => a === YOU || b === YOU

export interface SynSide {
  name: string
  slug?: string          // a celebrity: photo and a link to the chart
  sun: string | null
  moon: string | null
  rising: string | null
  city?: string | null
  adb?: string | null
}

function Person({ p }: { p: SynSide }) {
  return (
    <div className="synp">
      <Face name={p.name} slug={p.slug} sign={p.sun ?? undefined} size={72} />
      <b>{p.name}</b>
      {p.city ? <small>{p.city}</small> : null}
      <span className="signs">
        {p.sun ? <SignChip sign={p.sun} role="Sun" /> : null}
        {p.moon ? <SignChip sign={p.moon} role="Moon" /> : null}
        {p.rising ? <SignChip sign={p.rising} role="rising" /> : null}
      </span>
      {p.slug ? <Link className="more" href={`/celebrity-birth-charts/${p.slug}`}>Full chart</Link> : null}
      {p.adb ? <AdbCredit url={p.adb} name={p.name} /> : null}
    </div>
  )
}

// "Mixed", or "Some friction to Mixed" when the word moves with a birth time that is not known.
export function MatchBadge({ score }: { score: Pick<SynastryScore, 'tier' | 'range'> }) {
  return <b className={isRange(score) ? 'rng' : undefined}>{tierText(score)}</b>
}

// How much smoother than other pairs, said as exactly as the birth times allow.
function smoother(s: SynastryScore): string {
  if (!s.range || s.range.low === s.range.high) return `${s.ease}%`
  return isRange(s) ? `${s.range.low}% to ${s.range.high}%` : `about ${s.ease}%`
}

export function SynScore({ score, a, b }: { score: SynastryScore; a: string; b: string }) {
  const moves = isRange(score)
  const helps = lines(score.helps, a, b, 3)
  const strains = lines(score.strains, a, b, 2)
  return (
    <section className="lsec synscore" id="match">
      <div className="synhead">
        <span className={`mbig t-${score.tier}`}><MatchBadge score={score} /><small>match</small></span>
        <div>
          <h2>How well {withYou(a, b) ? 'you' : 'they'} fit</h2>
          <p className="lede">Smoother than {smoother(score)} of pairs of charts.{moves ? ' A birth time is not known, and the word changes with it, so this is the whole range for that day.' : ''} The word runs from Rare ease, the top 5% of pairs, through Easy, Mixed and Some friction, to Takes work. It says how smoothly two charts meet, not whether two people last.</p>
        </div>
      </div>
      <Facts items={[
        { label: 'Ease', value: <>{moves ? <span className="nb">{score.range?.low} to {score.range?.high}</span> : score.ease}<small className="of"> smoother than {smoother(score)} of pairs</small></> },
        { label: 'Spark', value: <>{score.spark}<small className="of"> more contact than {score.range ? 'about ' : ''}{score.spark}% of pairs</small></> },
      ]} />
      {helps.length ? <><h3>Helped most by</h3><ul className="pts">{helps.map((t, i) => <li key={i}>{t}</li>)}</ul></> : null}
      {strains.length ? <><h3>Strained most by</h3><ul className="pts">{strains.map((t, i) => <li key={i}>{t}</li>)}</ul></> : null}
      <p className="disclose">For entertainment. A score cannot tell you whether a relationship will work, so please do not make big decisions from it.</p>
    </section>
  )
}

function AspectText({ text }: { text: string }) {
  const [hook, ...rest] = text.split('\n\n')
  return <>{rest.length ? <p><b>{hook}</b></p> : <p>{hook}</p>}{rest.map((t, i) => <p key={i}>{t}</p>)}</>
}

export function SynAspects({ aspects, a, b, total, lede }: { aspects: SynastryAspect[]; a: string; b: string; total?: number; lede?: string }) {
  if (!aspects.length) return null
  return (
    <section className="lsec" id="aspects">
      <h2>How {withYou(a, b) ? 'your' : 'their'} planets meet</h2>
      <p className="lede">{lede ?? (total && total > aspects.length ? `The ${aspects.length} weightiest of ${total} contacts between the two charts.` : `${aspects.length} contacts between the two charts, the weightiest first.`)}</p>
      <div className="synasp">
        {aspects.map((x, i) => (
          <Fold key={i} open={i === 0}
            disc={{ color: x.mixed ? '#FBBF24' : x.isHarmonic ? '#34D399' : '#FB7185', icon: x.aspectType }}
            title={`${poss(a, true, '’')} ${POINT_NAME[x.planet1] ?? x.planet1} ${x.aspectType} ${poss(b, false, '’')} ${POINT_NAME[x.planet2] ?? x.planet2}`}
            sub={`${x.mixed ? 'Strong, could go either way' : x.isHarmonic ? 'Helps' : 'Strains'}, ${x.within ? `within ${x.within}° of exact` : `${x.orb}° from exact`}`}>
            <AspectText text={x.interpretation} />
          </Fold>
        ))}
      </div>
    </section>
  )
}

const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th']

// Where each person's planets land in the other's houses (only when the house
// owner's birth time is known; see lib/swisseph/overlays.ts).
export function SynOverlays({ overlays, a, b }: { overlays: HouseOverlay[]; a: string; b: string }) {
  if (!overlays.length) return null
  return (
    <section className="lsec" id="houses">
      <h2>Where {withYou(a, b) ? 'your' : 'their'} planets land</h2>
      <p className="lede">Each house is a part of life. A planet in the other person’s house shows where that person feels it most.</p>
      <div className="synasp">
        {overlays.map((o, i) => {
          const [who, whose] = o.from === 'a' ? [a, b] : [b, a]
          return (
            <Fold key={i} disc={{ color: DISC[o.planet], icon: BODY_ICON[o.planet] }}
              title={`${poss(who, true, '’')} ${POINT_NAME[o.planet] ?? o.planet} in ${poss(whose, false, '’')} ${ORD[o.house]} house`}>
              <AspectText text={o.text} />
            </Fold>
          )
        })}
      </div>
    </section>
  )
}

export default function SynastryView({ a, b, score, aspects, overlays, total, crumbs, kicker, lead, children }: {
  a: SynSide; b: SynSide
  score: SynastryScore | null
  aspects: SynastryAspect[]
  overlays?: HouseOverlay[]
  total?: number
  crumbs?: { label: string; href?: string }[]
  kicker?: string
  lead?: ReactNode
  children?: ReactNode   // between the score and the aspects (notes, save bar)
}) {
  const [sa, sb] = shortNames(a, b)
  return (
    <>
      <LearnHero crumbs={crumbs} kicker={kicker} title={`${a.name} and ${b.name}`}>
        {lead ?? (score ? <p>{tierText(score)} match: {withYou(a.name, b.name) ? 'your' : 'their'} charts meet more smoothly than {smoother(score)} of pairs.</p> : null)}
      </LearnHero>
      <div className="synpair"><Person p={a} /><span className="amp" aria-hidden="true">&amp;</span><Person p={b} /></div>
      {score ? <SynScore score={score} a={a.name} b={b.name} /> : null}
      {children}
      <SynAspects aspects={aspects} a={sa} b={sb} total={total} />
      {overlays ? <SynOverlays overlays={overlays} a={sa} b={sb} /> : null}
    </>
  )
}
