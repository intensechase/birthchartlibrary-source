import Link from 'next/link'
import type { ReactNode } from 'react'
import type { SynastryAspect } from '@/lib/swisseph/synastry'
import type { HouseOverlay } from '@/lib/swisseph/overlays'
import { BODY_ICON, ELEMENT_OF, signIcon } from '@/lib/redesign/astro'
import { POINT_NAME, SYN_WORD, isRange, tierText, type SynastryScore } from '@/lib/swisseph/synastry-score'
import { poss } from '@/components/SynastryScoreCard'
import { ELC, Face, SignChip } from '@/components/redesign/HomePage'
import { LearnHero, Fold } from '@/components/redesign/Learn'
import { Disc } from '@/components/redesign/Disc'
import { AdbCredit } from '@/components/AdbCredit'
import { HOUSE_WORDS } from '@/lib/birth-sky'
import { shortNames } from '@/lib/short-name'
import { YOU, contactPeople, fillNames } from '@/lib/names-in-text'

// Two charts compared (stage 'compare'): the celebrity compare pages and the
// synastry calculator result. Who the two are, the match word with Ease and
// Spark, then the strongest contacts grouped into what helps and what strains,
// each showing its first line until opened. Since 12/30 each person has a color (lavender, gold), a row leads with
// what it means, and opening it shows its two planets joined by a line (blue easy, dashed red hard, dotted either way).
const PA = '#C3CBFF', PB = '#F4C04E'
// The reader's own chart on the calculator result; the text then says "you" and "your".
export { YOU }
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

function Person({ p, color }: { p: SynSide; color: string }) {
  return (
    <div className="synp" style={{ ['--p' as string]: color }}>
      {/* No photo to show: their Sun sign, in its element's color (owner 12/30). */}
      {!p.slug && p.sun ? <Disc disc={{ color: ELC[ELEMENT_OF[p.sun]], icon: signIcon(p.sun) }} size={64} /> : <Face name={p.name} slug={p.slug} sign={p.sun ?? undefined} size={64} />}
      <b>{p.name}</b>
      <span className="signs">
        {p.sun ? <SignChip sign={p.sun} role="Sun" /> : null}
        {p.moon ? <SignChip sign={p.moon} role="Moon" /> : null}
        {p.rising ? <SignChip sign={p.rising} role="rising" /> : null}
      </span>
      {p.slug || p.adb ? <span className="foot">
        {p.slug ? <Link className="more" href={`/celebrity-birth-charts/${p.slug}`}>Full chart</Link> : null}
        {p.adb ? <AdbCredit url={p.adb} name={p.name} /> : null}
      </span> : null}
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

const STEPS = ['D', 'C', 'B', 'A', 'S'] as const

export function SynScore({ score, a, b }: { score: SynastryScore; a: string; b: string }) {
  const moves = isRange(score)
  const lo = STEPS.indexOf(moves ? score.range!.tierLow : score.tier), hi = STEPS.indexOf(moves ? score.range!.tierHigh : score.tier)
  return (
    <section className="lsec synsec synscore" id="match">
      <h2>How well {withYou(a, b) ? 'you' : 'they'} fit</h2>
      <div className={`synver t-${score.tier}`}>
        <span className="mbig"><MatchBadge score={score} /></span>
        <p>Smoother than {smoother(score)} of pairs of charts.{moves ? ' A birth time is not known, and the word changes with it, so this is the whole range for that day.' : ''} That says how easily two charts meet, not whether two people last.</p>
        <div className="synsteps" role="img" aria-label={`${tierText(score)}, on a scale from ${SYN_WORD.D} to ${SYN_WORD.S}`}>
          {STEPS.map((t, i) => <i key={t} className={i >= lo && i <= hi ? 'on' : undefined} />)}
          <small>{SYN_WORD.D}</small><small>{SYN_WORD.S}</small>
        </div>
        <p className="spark"><b>Spark {score.spark}</b> More contact between the two charts than {score.range ? 'about ' : ''}{score.spark}% of pairs.</p>
      </div>
      <p className="disclose">For entertainment. A score cannot tell you whether a relationship will work, so please do not make big decisions from it.</p>
    </section>
  )
}

// "5 help and 3 strain", "4 help, 3 strain, and 1 could go either way", or "all of them strain".
function groupCounts(h: number, s: number, m: number): string {
  if (h + s + m > 1 && !m && (!h || !s)) return h ? 'all of them help' : 'all of them strain'
  const parts = [`${h} help${h === 1 ? 's' : ''}`, `${s} strain${s === 1 ? 's' : ''}`]
  if (m) parts.push(`${m} could go either way`)
  return parts.length === 3 ? `${parts[0]}, ${parts[1]}, and ${parts[2]}` : `${parts[0]} and ${parts[1]}`
}

const kindOf = (x: SynastryAspect) => (x.mixed ? 'either' : x.isHarmonic ? 'easy' : 'hard')
const planet = (p: string) => POINT_NAME[p] ?? p
const APART: Record<string, string> = {
  conjunction: 'side by side', sextile: 'a sixth of the circle apart', square: 'a quarter of the circle apart',
  trine: 'a third of the circle apart', opposition: 'on opposite sides of the circle',
}

// The two planets and the line between them. The farther apart they are in the sky, the longer the line.
function Thread({ x, a, b }: { x: SynastryAspect; a: string; b: string }) {
  const end = (who: string, p: string, color: string, first: boolean) => (
    <span className="end" style={{ ['--p' as string]: color }}><Disc disc={{ color, icon: BODY_ICON[p] }} size={64} /><small>{poss(who, first, '’')}</small><b>{planet(p)}</b></span>
  )
  return (
    <div className={`synthread ${x.aspectType} ${kindOf(x)}`} aria-hidden="true">
      <i />{end(a, x.planet1, PA, true)}{end(b, x.planet2, PB, true)}
    </div>
  )
}

// One contact: what it means, then whose planets; the picture and the rest inside.
// both: the same two planets also meet the other way round, by another aspect, higher on the page (12/30).
// again: they meet the other way round by the same aspect, so the text prints once.
function AspectRow({ x, a, b, both = false, again = false, open = false }: { x: SynastryAspect; a: string; b: string; both?: boolean; again?: boolean; open?: boolean }) {
  const [hook, ...rest] = fillNames(x.interpretation, contactPeople(x, a, b)).split('\n\n')
  return (
    <Fold open={open} disc={[{ color: PA, icon: BODY_ICON[x.planet1] }, { color: PB, icon: BODY_ICON[x.planet2] }]}
      title={again ? 'The same again, the other way around.' : hook}
      sub={`${poss(a, true, '’')} ${planet(x.planet1)}, ${poss(b, false, '’')} ${planet(x.planet2)}`}>
      <Thread x={x} a={a} b={b} />
      {again ? <p>{planet(x.planet1)} and {planet(x.planet2)} meet twice between these two charts, once each way. The reading above applies here too, with the parts traded.</p> : rest.map((t, i) => <p key={i}>{t}</p>)}
      {both ? <p>{planet(x.planet1)} and {planet(x.planet2)} meet twice between these two charts, once each way. If the two readings seem to disagree, both can be true on different days.</p> : null}
      <p className="orb">{planet(x.planet1)} {x.aspectType} {planet(x.planet2)}: {APART[x.aspectType]}, {x.within ? `within ${x.within}° of exact` : `${x.orb}° from exact`}.</p>
    </Fold>
  )
}

const GROUPS = [['easy', 'What helps', 'None of the strongest contacts helps.'], ['hard', 'What strains', 'None of the strongest contacts strains.'], ['either', 'Could go either way', '']] as const
const SHOWN = 8

export function SynAspects({ aspects, a, b, total, lede }: { aspects: SynastryAspect[]; a: string; b: string; total?: number; lede?: string }) {
  if (!aspects.length) return null
  // The calculator sends every contact, strongest first: eight in the groups, the rest in one fold.
  const top = aspects.slice(0, SHOWN), quiet = aspects.slice(SHOWN)
  const of = (k: string) => top.filter(x => kindOf(x) === k)
  const order = [...GROUPS.flatMap(([k]) => of(k)), ...quiet]
  const twin = (x: SynastryAspect, same: boolean) => x.planet1 !== x.planet2 &&
    order.slice(0, order.indexOf(x)).some(y => y.planet1 === x.planet2 && y.planet2 === x.planet1 && (y.aspectType === x.aspectType) === same)
  const row = (x: SynastryAspect, i: number, open = false) => <AspectRow key={i} x={x} a={a} b={b} both={twin(x, false)} again={twin(x, true)} open={open} />
  const all = Math.max(total ?? 0, aspects.length)
  const count = all > top.length ? `The ${top.length} strongest of ${all} contacts between the two charts` : `The ${top.length} contacts between the two charts`
  return (
    <section className="lsec synsec" id="aspects">
      <h2>Why {withYou(a, b) ? 'you' : 'they'} fit the way {withYou(a, b) ? 'you' : 'they'} do</h2>
      <p className="lede">{lede ?? `${count}: ${groupCounts(of('easy').length, of('hard').length, of('either').length)}. Tap one to read it.`}</p>
      {GROUPS.map(([k, name, none]) => {
        const list = of(k)
        if (!list.length && !none) return null
        return (
          <div key={k}>
            <h3 className={`syngrp ${k}`}>{name}</h3>
            {k === 'either' ? <p className="lede sm">Strong meetings that work out well or badly depending on the two people.</p> : null}
            {list.length ? <div className="synasp">{list.map((x, i) => row(x, i, x === order[0]))}</div> : <p className="none">{none}</p>}
          </div>
        )
      })}
      {quiet.length ? <div className="synmore"><Fold title={quiet.length === 1 ? 'One quieter contact' : `${quiet.length} quieter contacts`} sub="Weaker, but still there"><div className="synasp">{quiet.map((x, i) => row(x, i))}</div></Fold></div> : null}
    </section>
  )
}

const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th']

// Where each person's planets land in the other's houses (only when the house
// owner's birth time is known; see lib/swisseph/overlays.ts).
// general: two celebrities. With real names, "Pitt feels responsible for the mortgage" would read as a fact about him,
// so the text keeps "the Saturn person" and only the title names them (12/30).
export function SynOverlays({ overlays, a, b, general = false }: { overlays: HouseOverlay[]; a: string; b: string; general?: boolean }) {
  if (!overlays.length) return null
  return (
    <section className="lsec synsec" id="houses">
      <h2>Where {withYou(a, b) ? 'your' : 'their'} planets land</h2>
      <p className="lede">Each house is a part of life. A planet in the other person’s house shows where that person feels it most.</p>
      {(['a', 'b'] as const).map(from => {
        const list = overlays.filter(o => o.from === from)
        if (!list.length) return null
        const [who, whose] = from === 'a' ? [a, b] : [b, a]
        return (
          <div className="synmore" key={from}>
            <Fold title={`${poss(who, true, '’')} planets in ${poss(whose, false, '’')} houses`} sub={list.length === 1 ? '1 reading' : `${list.length} readings`}>
              <div className="synasp">
                {list.map((o, i) => {
                  const [hook, ...rest] = fillNames(o.text, general ? {} : { [o.planet]: who, OTHER: whose }).split('\n\n')
                  // Both have this planet in the other's same house: the text prints once.
                  const again = overlays.slice(0, overlays.indexOf(o)).some(y => y.planet === o.planet && y.house === o.house)
                  return (
                    <Fold key={i} disc={{ color: from === 'a' ? PA : PB, icon: BODY_ICON[o.planet] }} title={`${planet(o.planet)} in the ${ORD[o.house]} house: ${HOUSE_WORDS[o.house]}`} sub={hook}>
                      {again
                        ? <p>This one goes both ways. Everything said about {poss(whose, false, '’')} {planet(o.planet)} in {poss(who, false, '’')} {ORD[o.house]} house applies here too, with the parts traded.</p>
                        : rest.map((t, k) => <p key={k}>{t}</p>)}
                    </Fold>
                  )
                })}
              </div>
            </Fold>
          </div>
        )
      })}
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
        {lead}
      </LearnHero>
      <div className="synpair"><Person p={a} color={PA} /><span className="amp" aria-hidden="true">&amp;</span><Person p={b} color={PB} /></div>
      {score ? <SynScore score={score} a={a.name} b={b.name} /> : null}
      {children}
      <SynAspects aspects={aspects} a={sa} b={sb} total={total} />
      {overlays ? <SynOverlays overlays={overlays} a={sa} b={sb} general={!!a.slug && !!b.slug} /> : null}
    </>
  )
}
