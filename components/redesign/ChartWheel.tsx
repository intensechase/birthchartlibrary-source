import { useId, useMemo, useState, useEffect, type KeyboardEvent } from 'react'
import Icon from '@/components/Icon'
import type { IconName } from '@/lib/icons/paths'
import type { VAspect, VBody } from '@/lib/redesign/celeb-view'
import { BODY_NAME, BODY_ICON, ELEMENT_OF, SIGN_NAMES, ordinal, bodySlug } from '@/lib/redesign/astro'
import { useCards } from './cards'
import { wheelAngle, spread, orbLimit, HARD, extraPoints, degMin } from '@/lib/redesign/wheel-layout'
import { track } from '@/lib/track'

// The classic chart wheel (DR-12, owner decisions in docs/site/2026-12-10-chart-wheel-plan.md): standard sign-aligned,
// Rising at 9 o'clock, counterclockwise; one wheel that follows the page's Placidus / Whole Sign switch and names the
// system; core points by default, "More points" adds South Node, Part of Fortune and Lilith; the five majors drawn
// with the page's own orbs (no line for conjunctions), hard red dashed, soft blue, wider orbs fainter; tap a planet to
// see only its lines. Only rendered once its section is opened (CelebPage).
const S = 420, C = 210
const R_OUT = 190, R_IN = 162, R_SIGN = 176 // zodiac band
const R_GLYPH = 147, R_DEG = 126 // a planet: glyph, then degree (+ R); sign is the band, exact minutes are in the table
const R_HOUSE = 113, R_ASP = 97 // house-number ring and the aspect circle inside it (about 45% of the wheel)
const PAD = 14 // room round the wheel so the AC / DC labels never touch the edge
const GAP = 10 // degrees between neighboring planet marks (room for a degree label at R_DEG)
const f = (v: number) => Math.round(v * 10) / 10
const pt = (a: number, r: number): [number, number] => [f(C + r * Math.cos((a * Math.PI) / 180)), f(C - r * Math.sin((a * Math.PI) / 180))]
const MORE_KEY = 'bcl-wheel-more'
const EXTRA_NAME: Record<string, string> = { SOUTH_NODE: 'South Node', FORTUNE: 'Part of Fortune', LILITH: 'Lilith' }
const nameOf = (id: string) => BODY_NAME[id] ?? EXTRA_NAME[id] ?? id
const oxford = (a: string[]) => (a.length > 2 ? a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1] : a.join(' and ')) // STYLE 1
const NO_RETRO = new Set(['NORTH_NODE', 'SOUTH_NODE', 'LILITH', 'FORTUNE'])

function sector(a0: number, a1: number, r0: number, r1: number) {
  const [x0, y0] = pt(a0, r1), [x1, y1] = pt(a1, r1), [x2, y2] = pt(a1, r0), [x3, y3] = pt(a0, r0)
  return `M${x0} ${y0}A${r1} ${r1} 0 0 0 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 1 ${x3} ${y3}Z`
}

// A glyph centred on (x, y). The extra points have no icon in the sprite, so they are drawn here on the same 24 grid.
function Glyph({ id, x, y, size }: { id: string; x: number; y: number; size: number }) {
  const t = `translate(${f(x - size / 2)} ${f(y - size / 2)})`
  if (id === 'SOUTH_NODE') return <g transform={`translate(${x} ${y}) rotate(180) translate(${-size / 2} ${-size / 2})`}><Icon name="north-node" size={size} /></g>
  if (id === 'FORTUNE' || id === 'LILITH') {
    return (
      <g transform={`${t} scale(${size / 24})`} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        {id === 'FORTUNE'
          ? <path d="M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0M6 6L18 18M18 6L6 18" />
          : <path d="M10 2.5A6.2 6.2 0 0 1 10 14.5A7.5 7.5 0 0 0 10 2.5ZM12 14.5V22M8.5 18.5H15.5" />}
      </g>
    )
  }
  return <g transform={t}><Icon name={(BODY_ICON[id] ?? id.toLowerCase()) as IconName} size={size} /></g>
}

export interface ChartWheelProps {
  bodies: VBody[]
  aspects: VAspect[]
  asc: number
  mc: number
  cusps: number[] // index 1 to 12
  system: string // "Placidus houses", "Whole Sign houses"
  lilith?: number | null
  /** The chart sheet covers the page's reading cards: it closes itself before one opens. */
  beforeCard?: () => void
  /** The reader's own chart with a Kite: a "Kite" button lights its six lines (owner 12/13). */
  kite?: { corners: string[]; tip: string } | null
}

export default function ChartWheel({ bodies, aspects, asc, mc, cusps, system, lilith, beforeCard, kite }: ChartWheelProps) {
  const [more, setMore] = useState(false)
  const [focus, setFocus] = useState<string | null>(null)
  const [kiteOn, setKiteOn] = useState(false) // the Kite shown alone; a tapped planet replaces it
  const [hot, setHot] = useState<string | null>(null) // an aspect button under the pointer or keyboard: its line lights up (owner 12/13)
  const uid = useId() // the page and the chart sheet can both draw a wheel: ids must not clash
  const cards = useCards()
  // Tap a planet: its lines stay, and a strip under the wheel links to its reading and its aspects' readings (owner 12/13).
  const read = (key: string) => { track('wheel_card'); beforeCard?.(); cards.open(key) }
  useEffect(() => { try { setMore(localStorage.getItem(MORE_KEY) === '1') } catch { /* private mode */ } }, [])
  const toggleMore = () => {
    const v = !more
    setMore(v)
    try { localStorage.setItem(MORE_KEY, v ? '1' : '0') } catch { /* private mode */ }
    if (v) track('wheel_more')
  }

  const points = useMemo(() => {
    const core = bodies.map(b => ({ id: b.id, lon: b.lon, retro: b.retro, house: b.house }))
    const extra = more ? extraPoints(bodies, asc, lilith).map(p => ({ ...p, retro: false, house: null as number | null })) : []
    const all = [...core, ...extra]
    const shown = spread(all.map(p => wheelAngle(p.lon, asc)), GAP)
    return all.map((p, i) => ({ ...p, a: wheelAngle(p.lon, asc), shown: shown[i] }))
  }, [bodies, asc, lilith, more])

  const lines = useMemo(() => aspects.filter(x => x.type !== 'conjunction').map(x => {
    const A = bodies.find(b => b.id === x.a), B = bodies.find(b => b.id === x.b)
    if (!A || !B) return null
    const strength = 1 - 0.6 * Math.min(1, x.orb / orbLimit(x.type, x.a, x.b))
    return { key: x.key, a: x.a, b: x.b, hard: HARD.has(x.type), p: pt(wheelAngle(A.lon, asc), R_ASP), q: pt(wheelAngle(B.lon, asc), R_ASP), strength }
  }).filter(Boolean) as { key: string; a: string; b: string; hard: boolean; p: [number, number]; q: [number, number]; strength: number }[], [aspects, bodies, asc])

  const hasLines = (id: string) => lines.some(l => l.a === id || l.b === id)
  const canRead = (id: string) => cards.has(bodySlug(id))
  const pick = (id: string) => { if (hasLines(id) || canRead(id)) { setHot(null); setKiteOn(false); setFocus(focus === id ? null : id) } }
  // The Kite's six lines: three trines between the corners, the tip's opposition and its two sextiles.
  const kiteIds = kite ? [...kite.corners, kite.tip] : []
  const inKite = (a: string, b: string) => !!kite && kiteIds.includes(a) && kiteIds.includes(b)
  const showKite = kiteOn && !!kite
  const toggleKite = () => { const v = !kiteOn; setKiteOn(v); setFocus(null); setHot(null); if (v) track('wheel_kite') }
  const kiteLine = kite ? `${oxford(kite.corners.map(nameOf))} make the Grand Trine; ${nameOf(kite.tip)} is the tip` : ''
  const onKey = (id: string) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(id) } }

  const ticks: string[] = []
  for (let d = 0; d < 360; d++) {
    const a = wheelAngle(d, asc), len = d % 10 === 0 ? 7 : d % 5 === 0 ? 5 : 2.5
    const [x0, y0] = pt(a, R_IN), [x1, y1] = pt(a, R_IN + len)
    ticks.push(`M${x0} ${y0}L${x1} ${y1}`)
  }
  const angles: [string, number][] = [['AC', asc], ['DC', asc + 180], ['MC', mc], ['IC', mc + 180]]
  const focusPt = focus ? points.find(p => p.id === focus) ?? null : null
  // Its aspects as the page lists them (conjunctions too, which have no line), closest first.
  const focusAsp = focus ? aspects.filter(x => x.a === focus || x.b === focus).sort((m, n) => m.orb - n.orb) : []
  const desc = [
    `Rising ${degMin(asc).deg}° ${SIGN_NAMES[Math.floor(((asc % 360) + 360) % 360 / 30)]}, Midheaven ${degMin(mc).deg}° ${SIGN_NAMES[Math.floor(((mc % 360) + 360) % 360 / 30)]}.`,
    ...points.map(p => {
      const { deg, min } = degMin(p.lon)
      return `${nameOf(p.id)} ${deg}°${String(min).padStart(2, '0')}′ ${SIGN_NAMES[Math.floor(((p.lon % 360) + 360) % 360 / 30)]}${p.house ? `, ${ordinal(p.house)} house` : ''}${p.retro && !NO_RETRO.has(p.id) ? ', retrograde' : ''}.`
    }),
  ].join(' ')

  return (
    <div className="wheel">
      {/* role group, not img: the planets inside are buttons, and a screen reader skips everything inside an img (a11y check 12/13) */}
      <svg viewBox={`${-PAD} ${-PAD} ${S + 2 * PAD} ${S + 2 * PAD}`} role="group" aria-labelledby={`${uid}t`} aria-describedby={`${uid}d`}>
        <title id={`${uid}t`}>{`Chart wheel, ${system}`}</title>
        <desc id={`${uid}d`}>{desc}</desc>
        {/* zodiac band: a faint element colour per sign, the sign's glyph in the middle */}
        {SIGN_NAMES.map((s, i) => {
          const a0 = wheelAngle(i * 30, asc), a1 = a0 + 30, [x, y] = pt(a0 + 15, R_SIGN)
          return (
            <g key={s} className={`el-${ELEMENT_OF[s]}`}>
              <path d={sector(a0, a1, R_IN, R_OUT)} className="band" />
              <Glyph id={s.toUpperCase()} x={x} y={y} size={15} />
            </g>
          )
        })}
        {SIGN_NAMES.map((s, i) => { const [x0, y0] = pt(wheelAngle(i * 30, asc), R_IN), [x1, y1] = pt(wheelAngle(i * 30, asc), R_OUT); return <path key={s} d={`M${x0} ${y0}L${x1} ${y1}`} className="rule" /> })}
        <circle cx={C} cy={C} r={R_OUT} className="rule" />
        <circle cx={C} cy={C} r={R_IN} className="rule" />
        <path d={ticks.join('')} className="tick" />
        {/* houses: cusp lines from the aspect circle to the band, numbers in the inner ring */}
        <circle cx={C} cy={C} r={R_HOUSE} className="rule" />
        <circle cx={C} cy={C} r={R_ASP} className="rule" />
        {Array.from({ length: 12 }, (_, k) => k + 1).map(h => {
          const a = wheelAngle(cusps[h], asc), next = wheelAngle(cusps[h === 12 ? 1 : h + 1], asc)
          const mid = a + ((((next - a) % 360) + 360) % 360) / 2
          const [x0, y0] = pt(a, R_ASP), [x1, y1] = pt(a, R_IN), [tx, ty] = pt(mid, (R_ASP + R_HOUSE) / 2)
          return (
            <g key={h}>
              <path d={`M${x0} ${y0}L${x1} ${y1}`} className="cusp" />
              <text x={tx} y={ty} className="hnum" textAnchor="middle" dominantBaseline="central">{h}</text>
            </g>
          )
        })}
        {angles.map(([label, lon]) => {
          const a = wheelAngle(lon, asc), [x0, y0] = pt(a, R_ASP), [x1, y1] = pt(a, R_OUT + 5), [tx, ty] = pt(a, R_OUT + 13)
          return (
            <g key={label}>
              <path d={`M${x0} ${y0}L${x1} ${y1}`} className="angle" />
              <text x={tx} y={ty} className="alabel" textAnchor="middle" dominantBaseline="central">{label}</text>
            </g>
          )
        })}
        {/* aspect lines, drawn at the true degrees */}
        <g className="asplines">
          {lines.map(l => {
            const mine = showKite ? inKite(l.a, l.b) : !!focus && (l.a === focus || l.b === focus)
            const lit = hot === l.key
            const opacity = lit ? 1 : hot ? (mine ? 0.25 : 0.06) : mine ? 1 : focus || showKite ? 0.06 : l.strength
            return <line key={l.key} x1={l.p[0]} y1={l.p[1]} x2={l.q[0]} y2={l.q[1]} className={`${l.hard ? 'hard' : 'soft'}${mine ? ' mine' : ''}${lit ? ' hot' : ''}`} style={{ opacity }} />
          })}
        </g>
        {/* planets: glyph (spread when crowded) and degree, R when retrograde; a tick at the true degree */}
        {points.map(p => {
          const { deg } = degMin(p.lon)
          const [g0, g1] = pt(p.shown, R_GLYPH), [d0, d1] = pt(p.shown, R_DEG)
          const [t0, t1] = pt(p.a, R_IN), [t2, t3] = pt(p.a, R_IN - 6), [c0, c1] = pt(p.shown, R_GLYPH + 10)
          const live = hasLines(p.id) || canRead(p.id)
          const dim = showKite ? !kiteIds.includes(p.id) : focus && focus !== p.id && !lines.some(l => (l.a === focus && l.b === p.id) || (l.b === focus && l.a === p.id))
          return (
            <g key={p.id} className={`pl${focus === p.id ? ' on' : ''}${dim ? ' dim' : ''}${p.id in EXTRA_NAME ? ' extra' : ''}`}
              {...(live ? { role: 'button', tabIndex: 0, 'aria-pressed': focus === p.id, 'aria-label': `${nameOf(p.id)}: show its aspects and reading`, onClick: () => pick(p.id), onKeyDown: onKey(p.id) } : {})}>
              <path d={`M${t0} ${t1}L${t2} ${t3}${Math.abs(p.shown - p.a) > 0.5 ? `L${c0} ${c1}` : ''}`} className="ptick" />
              {live ? <circle cx={g0} cy={g1} r={11} className="hit" /> : null}
              <Glyph id={p.id} x={g0} y={g1} size={17} />
              <text x={d0} y={d1} className="pdeg" textAnchor="middle" dominantBaseline="central">{deg}°{p.retro && !NO_RETRO.has(p.id) ? <tspan className="pret">R</tspan> : null}</text>
            </g>
          )
        })}
        <text x={8} y={S - 8} className="corner">{system}</text>
        <text x={S - 8} y={S - 8} className="corner" textAnchor="end">birthchartlibrary.com</text>
      </svg>
      {focusPt ? (
        <div className="wpick" aria-live="polite">
          <p>
            <b>{nameOf(focusPt.id)}</b> in {SIGN_NAMES[Math.floor((((focusPt.lon % 360) + 360) % 360) / 30)]}{focusPt.house ? `, ${ordinal(focusPt.house)} house` : ''}
            {canRead(focusPt.id) ? <> · <button type="button" className="tlink" onClick={() => read(bodySlug(focusPt.id))}>Read about it</button></> : null}
          </p>
          {focusAsp.length ? (
            <ul aria-label={`${nameOf(focusPt.id)}'s aspects`}>
              {focusAsp.map(x => (
                <li key={x.key}>{cards.has(x.key)
                  ? <button type="button" className={`wasp ${HARD.has(x.type) ? 'hard' : 'soft'}`} onClick={() => read(x.key)}
                    onMouseEnter={() => setHot(x.key)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(x.key)} onBlur={() => setHot(null)}>{nameOf(x.a)} {x.type} {nameOf(x.b)}</button>
                  : <span className="wasp">{nameOf(x.a)} {x.type} {nameOf(x.b)}</span>}</li>
              ))}
            </ul>
          ) : null}
          <p className="wpickfoot"><button type="button" className="tlink" onClick={() => setFocus(null)}>Show all lines</button></p>
        </div>
      ) : null}
      {showKite ? (
        <div className="wpick" aria-live="polite">
          <p>
            <b>Your Kite</b>: {kiteLine}
            {cards.has('kite') ? <> · <button type="button" className="tlink" onClick={() => read('kite')}>Read about it</button></> : null}
          </p>
          <p className="wpickfoot"><button type="button" className="tlink" onClick={() => setKiteOn(false)}>Show all lines</button></p>
        </div>
      ) : null}
      {showKite ? <p className="wprint" aria-hidden="true">Showing the Kite: {kiteLine}.</p> : null}
      {focusPt ? (
        // Paper copy of the strip (owner 12/13: print what's highlighted). Hidden on screen and from screen readers,
        // which already have the strip above.
        <p className="wprint" aria-hidden="true">
          Showing {nameOf(focusPt.id)} in {SIGN_NAMES[Math.floor((((focusPt.lon % 360) + 360) % 360) / 30)]}{focusPt.house ? `, ${ordinal(focusPt.house)} house` : ''}{focusAsp.length ? `, and its aspects: ${focusAsp.map(x => `${nameOf(x.a)} ${x.type} ${nameOf(x.b)}`).join(', ')}.` : '.'}
        </p>
      ) : showKite ? null : (
        <p className="wheelnote">
          AC is the rising sign and MC the Midheaven; DC and IC sit opposite them. Red dashed lines are squares and oppositions; blue lines are trines and sextiles. Fainter lines are wider.<span className="tapnote"> Tap a planet to see its aspects and read about it.</span>
        </p>
      )}
      <button type="button" className="toggle" aria-pressed={more} onClick={toggleMore}>
        More points <span className="knob" aria-hidden="true" />
      </button>
      {kite ? (
        <button type="button" className="toggle" aria-pressed={showKite} onClick={toggleKite}>
          Kite <span className="knob" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}
