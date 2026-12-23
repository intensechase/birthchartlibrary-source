// Saturn returns from a birth date alone. Pure math on a small table (lib/saturn-table.ts), safe in the browser.
// Positions are counted on past 360, so "the second return" is simply the birth position plus 720.
import { TABLE } from './saturn-table'
import { SIGN_NAMES } from '@/lib/redesign/astro'

const DAY = 86400000, STEP = TABLE.stepDays * DAY
const POS: number[] = (() => {
  const out = [TABLE.first, TABLE.second]
  for (let i = 0; i < TABLE.diffs.length; i += 2) out.push(2 * out[out.length - 1] - out[out.length - 2] + parseInt(TABLE.diffs.slice(i, i + 2), 36) - 648)
  return out.map(v => v / 1000)
})()

/** Saturn's position at a moment, in degrees, counted on past 360 (a smooth curve through four table points). */
export function saturnAt(ms: number): number {
  const t = (ms - TABLE.from) / STEP
  const i = Math.min(Math.max(Math.floor(t), 1), POS.length - 3), x = t - i
  const [a, b, c, d] = [POS[i - 1], POS[i], POS[i + 1], POS[i + 2]]
  return -a * x * (x - 1) * (x - 2) / 6 + b * (x + 1) * (x - 1) * (x - 2) / 2 - c * (x + 1) * x * (x - 2) / 2 + d * (x + 1) * x * (x - 1) / 6
}

/** Every moment Saturn crosses a position between two times, oldest first. */
export function crossings(target: number, from: number, to: number, step = DAY): number[] {
  const out: number[] = []
  let prev = saturnAt(from) - target
  for (let t = from + step; t <= to; t += step) {
    const cur = saturnAt(t) - target
    if (prev < 0 !== cur < 0) {
      let lo = t - step, hi = t
      while (hi - lo > 60000) { const m = (lo + hi) / 2; if (saturnAt(m) - target < 0 === prev < 0) lo = m; else hi = m }
      out.push(hi)
    }
    prev = cur
  }
  return out
}

// 29.4571 years is Saturn's average lap; its real position is never more than about 1.2 years ahead or behind that.
const LAP = 29.4571 * 365.25 * DAY, SLACK = 2.2 * 365.25 * DAY
const near = (target: number, guess: number, step?: number) => crossings(target, guess - SLACK, guess + SLACK, step)

export const FIRST_BIRTH = '1900-01-01'
export const signOf = (pos: number) => SIGN_NAMES[Math.floor(pos / 30) % 12]
/** Noon UTC on the birth date: the middle of the day it could have been. */
export function birthMs(date: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m) return null
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], 12)
  return new Date(ms).toISOString().slice(0, 10) === date && date >= FIRST_BIRTH && ms < Date.UTC(2028, 0, 1) ? ms : null
}
export function ageOn(birth: number, at: number): number {
  const b = new Date(birth), a = new Date(at)
  const before = a.getUTCMonth() < b.getUTCMonth() || (a.getUTCMonth() === b.getUTCMonth() && a.getUTCDate() < b.getUTCDate())
  return a.getUTCFullYear() - b.getUTCFullYear() - (before ? 1 : 0)
}

/** Saturn's exact place, and its house in Placidus (as stored with the chart) and Whole Sign; null without a birth time. */
export interface SaturnHouses { placidus: number; whole: number; lon: number }
export function saturnHouses(lon: number | null | undefined, asc: number | null | undefined, placidus: number | null | undefined): SaturnHouses | null {
  if (lon == null || asc == null || !placidus) return null
  return { placidus, lon, whole: ((Math.floor(lon / 30) - Math.floor(asc / 30) + 12) % 12) + 1 }
}

export interface SaturnPass { at: number; backward: boolean }
export interface SaturnReturn {
  n: number                 // 1, 2, 3
  passes: SaturnPass[]      // the exact crossings: one, or three
  signFrom: number          // first day Saturn is back in the birth sign
  signTo: number            // the last day it leaves it
  dips: boolean             // it steps out of the sign and back in between
  age: number
}
export interface SaturnAnswer {
  born: number
  position: number          // counted on past 360
  sign: string
  otherSign: string | null  // Saturn changed sign that day
  degree: number
  returns: SaturnReturn[]
  halfway: { age: number; at: number }[]   // Saturn opposite: about 14, 44, 73
  marginDays: number        // how far a date can move with an unknown birth hour; 0 when the time is known
  passesMayDiffer: boolean  // Saturn turns around so close to the spot that the hour of birth decides one pass or three
}

function passesFor(position: number, born: number, n: number, step?: number): SaturnPass[] {
  return near(position + 360 * n, born + LAP * n, step).map(at => ({ at, backward: saturnAt(at + DAY / 2) < saturnAt(at - DAY / 2) }))
}

/** `lon` is Saturn's exact place when the birth time is known (0 to 360); without it the date alone gives a range. */
export function saturnReturns(date: string, lon?: number): SaturnAnswer | null {
  const born = birthMs(date)
  if (born === null) return null
  const noon = saturnAt(born)
  const position = lon === undefined ? noon : noon + (((lon - noon) % 360) + 540) % 360 - 180
  // The birth could be any hour of that date anywhere from Hawaii to New Zealand.
  const early = lon === undefined ? saturnAt(born - 24 * 3600000) : position, late = lon === undefined ? saturnAt(born + 22 * 3600000) : position
  const signStart = Math.floor(position / 30) * 30
  let margin = 0, differ = false
  const returns = [1, 2, 3].map(n => {
    const passes = passesFor(position, born, n)
    for (const p of [early, late]) {
      const alt = passesFor(p, born, n)
      if (alt.length !== passes.length) differ = true
      else alt.forEach((x, i) => { margin = Math.max(margin, Math.abs(x.at - passes[i].at)) })
    }
    const into = near(signStart + 360 * n, born + LAP * n - (position - signStart) / 360 * LAP)
    const out = near(signStart + 30 + 360 * n, born + LAP * n + (signStart + 30 - position) / 360 * LAP)
    return { n, passes, signFrom: into[0], signTo: out[out.length - 1], dips: into.length + out.length > 2, age: ageOn(born, passes[0].at) }
  })
  const halfway = [0, 1, 2].map(k => near(position + 180 + 360 * k, born + LAP * (k + 0.5))[0]).map(at => ({ at, age: ageOn(born, at) }))
  const a = signOf(early), b = signOf(late), sign = signOf(position)
  return {
    born, position, sign, otherSign: a !== sign ? a : b !== sign ? b : null, degree: Math.floor(position % 30), returns, halfway,
    marginDays: lon === undefined ? Math.max(1, Math.ceil(margin / DAY)) : 0, passesMayDiffer: differ,
  }
}

/** Which return a reader cares about now: one under way (Saturn in the sign), else the next, else the last. */
export function returnNow(a: SaturnAnswer, now: number): { r: SaturnReturn; state: 'before' | 'sign' | 'exact' | 'after' | 'past' } {
  const r = a.returns.find(x => now <= x.signTo)
  if (!r) return { r: a.returns[2], state: 'past' }
  const first = r.passes[0].at, last = r.passes[r.passes.length - 1].at
  return { r, state: now < r.signFrom ? 'before' : now < first ? 'sign' : now <= last ? 'exact' : 'after' }
}

/** Every stretch Saturn spends in the sign it is in at `now`, on earlier laps: who is having a return today. */
export function saturnNow(now: number) {
  const pos = saturnAt(now), start = Math.floor(pos / 30) * 30
  const span = (back: number) => {
    const into = near(start - 360 * back, now - LAP * back - (pos - start) / 360 * LAP)
    const out = near(start + 30 - 360 * back, now - LAP * back + (start + 30 - pos) / 360 * LAP)
    return { from: into[0], to: out[out.length - 1] }
  }
  return { sign: signOf(pos), here: span(0), born: [1, 2, 3].map(span) }
}

export interface YearRow { year: number; signs: string[]; first: [number, number]; second: [number, number] }
/** For everyone born in a year: Saturn's sign or signs, and the earliest and latest exact dates. */
export function yearRow(year: number): YearRow {
  const signs: string[] = []
  const lim: [number, number][] = [[Infinity, -Infinity], [Infinity, -Infinity]]
  for (let t = Date.UTC(year, 0, 1, 12), end = Date.UTC(year, 11, 31, 12); ; t = Math.min(t + 10 * DAY, end)) {
    const pos = saturnAt(t), s = signOf(pos)
    if (!signs.includes(s)) signs.push(s)
    ;[1, 2].forEach((n, i) => {
      const p = passesFor(pos, t, n, 4 * DAY)
      lim[i] = [Math.min(lim[i][0], p[0].at), Math.max(lim[i][1], p[p.length - 1].at)]
    })
    if (t === end) break
  }
  return { year, signs, first: lim[0], second: lim[1] }
}
