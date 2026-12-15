// Builds everything the redesigned celebrity page shows, from stored chart data.
// SERVER ONLY: call from getStaticProps. It imports the interpretation library,
// which must never reach the browser bundle (10/25 chunk lesson).
//
// Text policy (structure notes, Issue 16): text unique to this chart (planet in
// sign, planet in house, rising, aspect pair) is included in full; generic text
// shared by every page (what the Sun is, what a trine is, sign and house basics)
// is cut to its first ~70 words with a link to its full page. Every word that
// ships is in the HTML (build list SEO guardrail).
import { readings } from '@/lib/content/read'
import { aspectTexts } from '@/lib/content/aspects'
import { hubTexts } from '@/lib/content/hubs'
import { CARD_BODY_INTRO, CARD_SIGN_INTRO, CARD_HOUSE_INTRO, STELLIUM_SIGN, STELLIUM_OPP, STELLIUM_JOB } from '@/lib/reading/card-intros'
import type { Entry } from '@/lib/content/you'
import { youTexts } from '@/lib/content/you'
import { ASPECTS, ASPECT_ORDER, natalOrb } from '@/lib/interpretations/aspects'
import { query } from '@/lib/db'
import { FRONT_PAGE_OK_SQL, QUALITY_BIO_SQL } from '@/lib/celebrities'
import { formatBirthTime } from '@/lib/format-birth'
import { RATING_SENTENCE } from '@/lib/birth-time-source'
import type { IconName } from '@/lib/icons/paths'
import { aspectAllDay, daySpans, degreeAllDay, roughSpans, signAt, type Span } from '@/lib/day-span'
import {
  SIGN_NAMES, ELEMENT_OF, MODE_OF, DISC, GROUP_COLOR, BODY_ORDER, TEN, BODY_NAME, BODY_ICON,
  bodySlug, signIcon, ordinal, HOUSE_KEYS, BODY_KEYS, houseDisc, interceptedIn, isWholeSignCusps, toWholeSign,
} from './astro'
import {
  type Dignity, RULER, modernRuler, EXALT, DIGNITY_LABEL, DIGNITY_MEANING, OUTER_DIGNITY, OUTER_DIGNITY_SHORT, GROUP_TEXT, TRIPLICITY, isDayChart,
  NUM_KEYWORD, NUM_MEANING, YEAR_THEME, NUM_WHAT, TERM_TEXT, PHASES,
} from './texts'
import { dignityTag } from './dignity-tag'

// ---------- view types (plain JSON, passed as props) ----------
// alt: with no birth time, the other sign this body held on the birth day (it changed sign that day).
export interface VBody { id: string; sign: string; deg: number; lon: number; house: number | null; retro: boolean; dignity: Dignity | null; dignity2?: Dignity | null; alt?: { sign: string; when: 'earlier' | 'later' }; noDeg?: true }
export interface VLink { href: string; label: string }
export interface VPart { head: string; icon?: IconName; sign?: string; text: string; more?: VLink; dig?: boolean }
export interface VChip { label: string; small?: string; icons?: IconName[]; card?: string; href?: string; tone?: 'dominant' | 'lacking' | 'plain'; compact?: true }
export interface VDisc { color: string; icon?: IconName; mark?: string; text?: string; house?: number }
export interface VCard {
  key: string; title: string; line?: string; disc: VDisc
  badges?: string[] // planet cards: house, major dignity, retrograde (shown in color under the line)
  tags?: string[] // planet cards: what the planet is about, as plain words (same keys as the planets page)
  switcher?: 'planets' | 'Elements' | 'Modalities' | 'Polarity' | 'numbers'
  chips: VChip[]; parts: VPart[]
  /** Lean celebrity pages only: the library links of the parts, kept for the closed-card HTML. */
  links?: VLink[]
  dignity?: { cells: { label: string; value: string; on: boolean }[] }
  ring?: string
  people?: { title: string; list: { name: string; slug: string }[] }
}
// loose: no birth time, so the aspect held all day but its exact orb isn't known.
export interface VAspect { key: string; a: string; b: string; type: string; orb: number; loose?: true }
export interface VGroup { name: 'Elements' | 'Modalities' | 'Polarity'; members: { m: string; n: number; max: number; status: 'dominant' | 'lacking' | '' }[] }
export interface VNumber { key: string; name: string; value: number; shown?: string; keyword: string }
export interface VTile { label: string; value: string; card: string }
export interface VTier { tier: string; rodden: string | null; meaning: string | null; url: string | null; collector?: string | null }
export interface CelebView {
  name: string
  hasTime: boolean
  asc: number | null
  mc: number | null
  cusps: number[] | null // index 1 to 12
  risingSign: string | null
  day: boolean | null // day chart (Sun above the horizon); null without a birth time
  bodies: VBody[]
  aspects: VAspect[]
  groups: VGroup[]
  numbers: VNumber[]
  tiles: VTile[]
  standsOut?: { card: string; title: string; note: string; icons: IconName[] }[] // what an astrologer mentions first
  bigThree: { card: string; label: string; sign: string; disc: VDisc }[]
  // Untimed charts: bodies that changed sign during the birth day (noon sign shown, either is possible).
  said?: Record<string, string> // a visitor's own chart: one line per Big Three card
  signChanges: { id: string; name: string; noon: string; alt: string; when: 'earlier' | 'later' }[]
  tier: VTier | null
  cards: Record<string, VCard>
  noAds: boolean
  fortuneHouse?: number | null // house of the Part of Fortune (timed charts)
  // The same chart in Whole Sign houses (12/9 switch): only the parts that change with the house
  // system, and only the cards that differ. Absent when no planet changes house, no time, or the chart
  // is already Whole Sign (far north). docs/site/2026-12-09-house-system-switch-plan.md
  wholeSign?: HouseLayer
  /** Celebrity pages: card bodies (and the Whole Sign layer) left out of the page data, loaded on demand
   *  (lib/redesign/card-texts.ts). hasWholeSign keeps the switch showing until the layer arrives. */
  lazyTexts?: true
  hasWholeSign?: true
  /** Lilith's longitude (timed charts): only the chart wheel's "More points" uses it. */
  lilith?: number
  /** The reader's own chart with a Kite (owner 12/13): its card, and the wheel's Kite button. */
  kite?: { corners: string[]; tip: string } | null
}
export type HouseLayer = Pick<CelebView, 'bodies' | 'cusps' | 'fortuneHouse' | 'standsOut' | 'cards'>

interface InChart {
  planets: { planet: string; sign: string; signDegree: number; house: number; retrograde: boolean; longitude: number }[]
  houseCusps?: number[]
  ascendantSign: string
  midheavenSign: string
  ascendant: number
  midheaven: number
}

// ---------- small helpers ----------
const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const signOfLon = (lon: number) => SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]
// The house a longitude falls in, from cusps indexed 1 to 12.
function houseOfLon(lon: number, cusps: number[]): number {
  for (let h = 1; h <= 12; h++) {
    const start = cusps[h], span = (((cusps[h === 12 ? 1 : h + 1] - start) % 360) + 360) % 360
    if ((((lon - start) % 360) + 360) % 360 < span) return h
  }
  return 1
}
const list = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] ?? '')
// STYLE 1 (Oxford comma); list() above predates the rule and is used site-wide, so the Kite uses this one.
const oxford = (a: string[]) => (a.length > 2 ? a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1] : a.join(' and '))
const the = (id: string) => (id === 'SUN' || id === 'MOON' ? 'the ' + BODY_NAME[id] : BODY_NAME[id])
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const art = (w: string) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w // "an opposition", "a trine"
const possessive = (name: string) => (name.endsWith('s') ? name + '’' : name + '’s')

// First whole sentences reaching ~70 words: the short version of shared text.
// "the Sun", "the North Node", but plain "Venus", "Chiron".
const theName = (id: string) => (['SUN', 'MOON', 'NORTH_NODE'].includes(id) ? 'the ' : '') + BODY_NAME[id]

function lead(text: string, min = 70): string {
  const first = text.replace(/\r\n/g, '\n').split(/\n\s*\n/)[0].trim()
  const sentences = first.split(/(?<=[.!?])\s+(?=[A-Z])/)
  let out = '', words = 0
  for (const s of sentences) {
    out += (out ? ' ' : '') + s
    words += s.split(/\s+/).length
    if (words >= min) break
  }
  return out
}

export function dignityOf(id: string, sign: string): Dignity | null {
  const ex = EXALT[id]
  if (!ex) return null
  const homes = SIGN_NAMES.filter(s => RULER[s] === id)
  const opp = (s: string) => SIGN_NAMES[(SIGN_NAMES.indexOf(s as never) + 6) % 12]
  if (homes.includes(sign as never)) return 'rulership'
  if (ex === sign) return 'exaltation'
  if (homes.map(opp).includes(sign as never)) return 'detriment'
  if (opp(ex) === sign) return 'fall'
  return 'peregrine'
}
// A second major dignity in the same sign. Only Mercury has one: exalted in its own Virgo, and in
// fall in Pisces, which is also its detriment (review 12/9: show both, not just the first).
export function secondDignityOf(id: string, sign: string): Dignity | null {
  const first = dignityOf(id, sign), ex = EXALT[id]
  if (!ex) return null
  const opp = (s: string) => SIGN_NAMES[(SIGN_NAMES.indexOf(s as never) + 6) % 12]
  if (first === 'rulership' && ex === sign) return 'exaltation'
  if (first === 'detriment' && opp(ex) === sign) return 'fall'
  return null
}
export { dignityTag }

const ROLE: Record<string, string> = {
  SUN: 'identity and purpose', MOON: 'feelings and needs', MERCURY: 'mind and voice', VENUS: 'love and taste',
  MARS: 'drive and nerve', JUPITER: 'growth and faith', SATURN: 'discipline and limits', URANUS: 'change and freedom',
  NEPTUNE: 'dreams and ideals', PLUTO: 'power and rebirth',
}
const NATURE_LINE: Record<string, string> = {
  harmonious: 'The two cooperate easily, so their themes support each other.',
  challenging: 'The angle sets them against each other, a friction that pushes for growth and action.',
  neutral: 'The two fuse, so their themes act as one, for better or worse.',
}
const NATURE_SAY: Record<string, string> = { harmonious: 'Easy aspect', challenging: 'Hard aspect', neutral: 'Blending aspect' }

// Numerology (Pythagorean letter values)
const digits = (n: number) => String(n).split('').reduce((a, b) => a + Number(b), 0)
function reduce(n: number): number { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = digits(n); return n }
const letterValue = (c: string) => ((c.charCodeAt(0) - 65) % 9) + 1
const lettersOf = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z ]/g, '')

// Both signs of a body that changed sign that day, in the order it held them.
export const either = (b: VBody) => (!b.alt ? b.sign : b.alt.when === 'earlier' ? `${b.alt.sign} or ${b.sign}` : `${b.sign} or ${b.alt.sign}`)

// ---------- the builder ----------
type BuildOpts = Parameters<typeof buildOneView>[0]
export async function buildCelebView(opts: BuildOpts): Promise<CelebView> {
  const view = await buildOneView(opts)
  const c = opts.chart, cusps = c.houseCusps
  if (!opts.birthTime || !cusps || cusps.length < 12 || isWholeSignCusps(cusps)) return view
  const wsChart = toWholeSign(c)
  if (!wsChart.planets.some((p, i) => p.house !== c.planets[i].house)) return view
  const ws = await buildOneView({ ...opts, chart: wsChart, houseSystem: 'W' })
  const cards: Record<string, VCard> = {}
  for (const [k, card] of Object.entries(ws.cards)) if (JSON.stringify(card) !== JSON.stringify(view.cards[k])) cards[k] = card
  view.wholeSign = { bodies: ws.bodies, cusps: ws.cusps, fortuneHouse: ws.fortuneHouse, standsOut: ws.standsOut, cards }
  return view
}

async function buildOneView(opts: {
  name: string; slug: string; birthDate: string; birthTime: string | null; birthCity: string
  birthName: string | null; chart: InChart
  tierSource: { rating: string | null; meaning: string | null; url: string | null; collector?: string | null } | null
  frontPageSkip: boolean
  lat?: number | null; lng?: number | null
  // A visitor's own chart: card text says "your" instead of a name, no time grade.
  you?: boolean
  // 'W' = the chart's houses are Whole Sign (built by buildCelebView for the switch).
  houseSystem?: 'P' | 'W'
}): Promise<CelebView> {
  const { name, slug, chart } = opts
  const hasTime = !!opts.birthTime
  const N = opts.you ? 'your' : possessive(name)
  const NS = cap(N)  // at the start of a sentence
  // On the reader's own chart the placement readings speak to them (STYLE: "you" for the reader's own
  // chart; lib/reading/planet-text.ts, 252 texts). Elsewhere, and where no "you" text exists (outer
  // planets in signs are generational), the third-person library text.
  // Library texts come from the database (phase 2 step 4, 12/9); the "you" texts switch in a later family.
  const [libSign, libHouse, aspectTx, angleTx, youTx, hubTx] = await Promise.all([readings('planet_sign'), readings('planet_house'), aspectTexts(), readings('angle_sign'), youTexts(), hubTexts()])
  // "You" texts + reading entries from the database (family 5, 12/9), same maps and keys as the old code copy.
  const { ENTRIES, YOU_IN_SIGN, YOU_IN_HOUSE, YOU_ON_ANGLE, YOU_RISING, YOU_MC, YOU_FORTUNE } = youTx
  // Angle library texts from the database (family 4, 12/9): sign NULL = what the angle is; with a sign = the angle in that sign.
  const ANGLE_GENERAL = { ASC: angleTx.text({ planet: 'ASC' }), MC: angleTx.text({ planet: 'MC' }), POF: angleTx.text({ planet: 'POF' }) }
  const angleIn = (angle: string, sign: string) => angleTx.text({ planet: angle, sign })
  const getPlanetInSign = (id: string, sign: string) => (opts.you && YOU_IN_SIGN[`${id}_${sign}`]) || libSign.text({ planet: id, sign })
  const getPlanetInHouse = (id: string, house: number) => (opts.you && YOU_IN_HOUSE[`${id}_H${house}`]) || libHouse.text({ planet: id, house })
  // The reader's own chart also gets the reading page's entries (lib/reading/entries.ts, 'you' voice):
  // aspects, the sign on each house, Sun with rising. Each becomes the reading (12/8: the reading page folds into
  // the chart page). "In short" / "Watch for" were retired 12/9 and their columns dropped 12/11 (migration 0023).
  const youEntry = (key: string): Entry | null => (opts.you ? ENTRIES[key] ?? null : null)
  const entryParts = (e: Entry, head: string, icon?: IconName, sign?: string): VPart[] => e.plain
    // Plain voice (12/9): the text alone, like the placement cards; no hook, "In short" or "Watch for".
    ? [{ head, ...(icon ? { icon } : {}), ...(sign ? { sign } : {}), text: e.text }]
    : [
    { head, ...(icon ? { icon } : {}), ...(sign ? { sign } : {}), text: `${e.hook}

${e.text}` },
  ]
  const cards: Record<string, VCard> = {}

  const bodies: VBody[] = BODY_ORDER.flatMap(id => {
    const p = chart.planets.find(x => x.planet === id)
    if (!p) return []
    return [{ id, sign: p.sign, deg: p.signDegree, lon: p.longitude, house: hasTime ? p.house : null, retro: p.retrograde, dignity: dignityOf(id, p.sign), dignity2: secondDignityOf(id, p.sign) }]
  })
  // No birth time: state only what held from local midnight to midnight (lib/day-span.ts).
  // A body that changed sign could be in either, so both are given.
  let spans: Record<string, Span> | null = null
  if (!hasTime) {
    try {
      spans = opts.lat != null && opts.lng != null ? await daySpans(opts.birthDate.slice(0, 10), opts.lat, opts.lng) : null
    } catch { /* fall back to rough spans */ }
    spans ??= roughSpans(chart.planets)
    for (const b of bodies) {
      const s = spans[b.id]
      if (!s) continue
      const [s0, s1] = [signAt(s.start), signAt(s.end)]
      if (s0 !== s1) {
        if (b.sign === s0) b.alt = { sign: s1, when: 'later' }
        else if (b.sign === s1) b.alt = { sign: s0, when: 'earlier' }
        b.dignity = null
        b.dignity2 = null
      }
      b.retro = s.retroStart && s.retroEnd
      if (degreeAllDay(s) === null) b.noDeg = true
    }
  }
  const byId = Object.fromEntries(bodies.map(b => [b.id, b]))
  const lilithLon = chart.planets.find(p => p.planet === 'LILITH')?.longitude ?? null
  const ten = bodies.filter(b => TEN.includes(b.id))
  const settled = ten.filter(b => !b.alt) // in one sign all day (everyone, when the time is known)
  const unsettled = ten.filter(b => b.alt)
  const cusps = hasTime && chart.houseCusps && chart.houseCusps.length >= 12
    ? [0, ...chart.houseCusps.slice(chart.houseCusps.length === 13 ? 1 : 0, (chart.houseCusps.length === 13 ? 1 : 0) + 12)]
    : null
  const risingSign = hasTime ? chart.ascendantSign : null
  const day = hasTime ? isDayChart(byId.SUN?.lon, chart.ascendant) : null
  let fortuneHouse: number | null = null

  // ---- aspects (ten planets, the site's own orbs) ----
  const aspects: VAspect[] = []
  for (let i = 0; i < ten.length; i++) for (let j = i + 1; j < ten.length; j++) {
    let d = Math.abs(ten[i].lon - ten[j].lon); if (d > 180) d = 360 - d
    for (const t of ASPECT_ORDER) {
      const A = ASPECTS[t], orb = Math.abs(d - A.degree)
      const limit = natalOrb(t, ten[i].id, ten[j].id)
      if (orb > limit) continue
      if (spans && !aspectAllDay(spans[ten[i].id], spans[ten[j].id], A.degree, limit)) continue
      aspects.push({ key: `${bodySlug(ten[i].id)}-${t}-${bodySlug(ten[j].id)}`, a: ten[i].id, b: ten[j].id, type: t, orb: Math.round(orb * 100) / 100, ...(spans ? { loose: true as const } : {}) })
    }
  }
  const aspectChips = (id: string): VChip[] => aspects.filter(x => x.a === id || x.b === id).map(x => {
    const o = x.a === id ? x.b : x.a
    // Compact (12/8): symbols + orb on the chip; the full name is its accessible label and tooltip.
    return { label: `${cap(x.type)} ${BODY_NAME[o]}`, small: x.loose ? undefined : `${x.orb.toFixed(1)}°`, icons: [x.type as IconName, BODY_ICON[o]], card: x.key }
  })

  // ---- people who share a placement (3 each, written profiles only) ----
  async function sharing(col: 'sun_sign' | 'moon_sign' | 'rising_sign', sign: string | null) {
    if (!sign) return []
    try {
      return await query<{ name: string; slug: string }>(
        `SELECT name, slug FROM celebrities WHERE ${col} = $1 AND slug != $2 AND image_url IS NOT NULL AND ${QUALITY_BIO_SQL} AND ${FRONT_PAGE_OK_SQL}
         ${col === 'rising_sign' ? 'AND birth_time IS NOT NULL' : ''} ORDER BY RANDOM() LIMIT 3`, [sign, slug])
    } catch { return [] }
  }
  // Every other planet in its sign (game plan 2a, 12/8): read from the stored chart (jsonb containment;
  // ~13 ms on the server). Same filters as above: photo, finished bio, not hidden from the front page.
  async function sharingPlanet(id: string, sign: string | null) {
    if (!sign) return []
    try {
      return await query<{ name: string; slug: string }>(
        `SELECT name, slug FROM celebrities WHERE chart_data->'planets' @> $1::jsonb AND slug != $2 AND image_url IS NOT NULL AND ${QUALITY_BIO_SQL} AND ${FRONT_PAGE_OK_SQL}
         ORDER BY RANDOM() LIMIT 3`, [JSON.stringify([{ planet: id, sign }]), slug])
    } catch { return [] }
  }
  const OTHER = ['MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO', 'NORTH_NODE']
  const [sunPeople, moonPeople, risingPeople, ...otherPeople] = await Promise.all([
    sharing('sun_sign', byId.SUN && !byId.SUN.alt ? byId.SUN.sign : null), sharing('moon_sign', byId.MOON && !byId.MOON.alt ? byId.MOON.sign : null), sharing('rising_sign', risingSign),
    ...OTHER.map(id => sharingPlanet(id, byId[id] && !byId[id].alt ? byId[id].sign : null)),
  ])
  const peopleOf: Record<string, { name: string; slug: string }[]> = { SUN: sunPeople, MOON: moonPeople, ...Object.fromEntries(OTHER.map((id, i) => [id, otherPeople[i]])) }

  // ---- planet cards ----
  let outerDignitySaid = false // the long outer-planet dignity note goes on the first outer card only
  for (const b of bodies) {
    const id = b.id, P = hubTx.planet(id), slugP = bodySlug(id) // P: hub texts from the database (12/11)
    const chips: VChip[] = []
    const ruler = RULER[b.sign]
    if (!b.alt && ruler && ruler !== id && byId[ruler]) chips.push({ small: 'Ruler', label: BODY_NAME[ruler] + (hasTime ? ` ${ordinal(byId[ruler].house!)}` : ''), icons: [BODY_ICON[ruler]], card: bodySlug(ruler) })
    if (cusps) for (let h = 1; h <= 12; h++) {
      const hs = signOfLon(cusps[h])
      if (RULER[hs] === id) chips.push({ small: 'Rules', label: `${ordinal(h)} house`, card: `house-${h}` })
      else if (modernRuler(hs) === id) chips.push({ small: 'Modern ruler', label: `${ordinal(h)} house`, card: `house-${h}` })
    }
    chips.push(...aspectChips(id))

    const parts: VPart[] = []
    let onAngleSameHouse = false
    if (CARD_BODY_INTRO[id] || P?.description) parts.push({ head: `What ${theName(id)} is`, icon: BODY_ICON[id], text: CARD_BODY_INTRO[id] ?? lead(P?.description ?? ''), more: { href: `/astrology-planets/${id.toLowerCase()}`, label: `All about ${theName(id)}` } })
    // On an angle (within 5° of the Midheaven or Ascendant), own chart only, where a text exists
    // (owner 12/9): the most personal fact about an outer planet, so it leads the readings. When the
    // planet counts in the house before the angle, say so, since that house text reads differently.
    if (opts.you && hasTime) for (const [ang, lon, label, angHouse] of [['MC', chart.midheaven, 'Midheaven', 10], ['ASC', chart.ascendant, 'Ascendant', 1]] as const) {
      // A hand-written card text first, else the plain reading entry for that conjunction (12/9 Step 5).
      const conj = youEntry(`${id}|conjunction|${ang}`)
      const text = YOU_ON_ANGLE[`${id}_${ang}`] ?? (conj?.plain ? conj.text : undefined)
      if (!text || lon == null) continue
      let d = Math.abs(b.lon - lon); if (d > 180) d = 360 - d
      if (d > 5) continue
      // Only when the angle is that house's cusp (Placidus; not the Whole Sign fallback above ~66°).
      const isCusp = cusps ? Math.abs(((cusps[angHouse] - lon + 540) % 360) - 180) < 0.5 : false
      const before = isCusp && b.house && b.house !== angHouse
        ?` By house it counts in your ${ordinal(b.house)}, since the ${ordinal(angHouse)} begins ${Math.max(1, Math.round(d))}° later, but this close to the ${label} most astrologers read it as on it.`
        : ''
      parts.push({ head: `${BODY_NAME[id]} on the ${label}`, icon: BODY_ICON[id], text: text + before })
      if (b.house === angHouse) onAngleSameHouse = true // review 3 (Kelly): the house text would say it again
    }
    // The Moon moves about half a degree an hour: within 1° of a sign edge, a birth time off by an hour
    // or two changes the sign. Say so plainly (review 3, Kelly's Moon at 0° Leo).
    if (id === 'MOON' && hasTime && !b.alt && !b.noDeg && (b.deg < 1 || b.deg > 29)) {
      const i = SIGN_NAMES.indexOf(b.sign as never), early = b.deg < 1
      const other = SIGN_NAMES[(i + (early ? 11 : 1)) % 12]
      const hrs = Math.max(1, Math.round((early ? b.deg : 30 - b.deg) / 0.5))
      parts.push({ head: 'Near the edge of the sign', icon: BODY_ICON[id], text: early
        ? `The Moon had moved into ${b.sign} about ${hrs === 1 ? 'an hour' : `${hrs} hours`} before this birth time. If the recorded time is that much too late, it would be a ${other} Moon, so the ${other} reading is worth a look too.`
        : `The Moon was about ${hrs === 1 ? 'an hour' : `${hrs} hours`} from moving into ${other}. If the recorded time is that much too early, it would be a ${other} Moon, so the ${other} reading is worth a look too.` })
    }
    const couldBe = !b.alt ? [b.sign] : b.alt.when === 'earlier' ? [b.alt.sign, b.sign] : [b.sign, b.alt.sign]
    for (const s of couldBe) {
      const inSign = getPlanetInSign(id, s)
      if (inSign) parts.push({ head: `${BODY_NAME[id]} in ${s}`, sign: s, text: inSign, more: { href: `/interpretations/${slugP}-in-${s.toLowerCase()}`, label: `${BODY_NAME[id]} in ${s} in other charts` } })
    }
    let dignity: VCard['dignity']
    if (b.dignity) {
      const homes = SIGN_NAMES.filter(s => RULER[s] === id)
      const opp = (s: string) => SIGN_NAMES[(SIGN_NAMES.indexOf(s as never) + 6) % 12]
      const ex = EXALT[id], T = cap(the(id))
      const say: Record<Dignity, string> = {
        rulership: `${T} is at home in ${b.sign}, ${homes.length > 1 ? 'one of its own signs' : 'its own sign'}, so it works here fully as itself, with nothing in its way.`,
        exaltation: `${T} is exalted in ${b.sign}, an honored guest there.`,
        detriment: `${b.sign} sits opposite ${the(id)}’s home in ${list(homes.filter(h => opp(h) === b.sign))}. It has to work against the grain to act like itself.`,
        fall: `${b.sign} is ${the(id)}’s fall, the sign opposite its exaltation in ${ex}. It is least at ease here and works harder to feel settled.`,
        peregrine: `${T} neither rules nor is exalted in ${b.sign}, and it isn't in detriment or fall there, so it has no major dignity. It acts on its own terms and leans on the planets around it.`,
      }
      // Lilly's triplicity: a smaller dignity that depends on day or night (Mars holds water either way).
      const el = ELEMENT_OF[b.sign], [byDay, byNight] = TRIPLICITY[el]
      const both = byDay === id && byNight === id
      let trip = ''
      if (both) trip = ` It also holds triplicity in ${el.toLowerCase()} signs by day and by night, one of the smaller traditional dignities.`
      else if (day !== null && (day ? byDay : byNight) === id) trip = ` Because this is a ${day ? 'day' : 'night'} chart, it also holds triplicity in ${el.toLowerCase()} signs, one of the smaller traditional dignities.`
      else if (day === null && (byDay === id || byNight === id)) trip = ` In a ${byDay === id ? 'day' : 'night'} chart it would also hold triplicity in ${el.toLowerCase()} signs, one of the smaller traditional dignities; without a birth time, day or night isn't known.`
      // Mercury's double standings (Virgo, Pisces): one more sentence, and both cells lit.
      const also = b.dignity2 === 'exaltation'
        ? ` ${b.sign} is also where ${the(id)} is exalted, so it holds both of the strongest standings at once.`
        : b.dignity2 === 'fall'
        ? ` ${b.sign} is also ${the(id)}’s fall, the sign opposite its exaltation in ${ex}, so it is in detriment and fall at once.`
        : ''
      const is = (d: Dignity) => b.dignity === d || b.dignity2 === d
      parts.push({ head: `${dignityTag(b, DIGNITY_LABEL)} in ${b.sign}`, text: `${say[b.dignity]}${also}${trip} ${DIGNITY_MEANING[b.dignity]}`, dig: true })
      dignity = { cells: [
        { label: 'At home', value: list(homes), on: is('rulership') },
        { label: 'Exalted', value: ex, on: is('exaltation') },
        { label: 'Detriment', value: list(homes.map(opp)), on: is('detriment') },
        { label: 'Fall', value: opp(ex), on: is('fall') },
      ] }
    } else if (!b.alt && ['URANUS', 'NEPTUNE', 'PLUTO'].includes(id)) {
      parts.push({ head: `Dignity in ${b.sign}`, text: outerDignitySaid ? OUTER_DIGNITY_SHORT(BODY_NAME[id]) : OUTER_DIGNITY })
      outerDignitySaid = true
    }
    // (Day/night chart: its own card from the 'Born' tile; no longer repeated in the Sun card, 12/8.)
    if (b.house && !onAngleSameHouse) {
      const inHouse = getPlanetInHouse(id, b.house)
      if (inHouse) parts.push({ head: `${BODY_NAME[id]} in the ${ordinal(b.house)} house`, icon: BODY_ICON[id], text: inHouse, more: { href: `/interpretations/${slugP}-in-house-${b.house}`, label: `${BODY_NAME[id]} in the ${ordinal(b.house)} house in other charts` } })
    }
    const people = peopleOf[id] ?? []
    cards[slugP] = {
      key: slugP, title: `${BODY_NAME[id]} in ${either(b)}`,
      line: b.alt
        ? `Moved from ${couldBe[0]} to ${couldBe[1]} that day, so without a birth time either is possible`
        : b.noDeg ? 'Degree and house need a birth time' // untimed: say what's missing rather than repeat the sign (12/8)
        : !hasTime ? `${Math.floor(b.deg)}° · house needs a birth time`
        : `${Math.floor(b.deg)}°`, // the title already names the sign; badges follow on the same line
      tags: BODY_KEYS[id]?.split(', '),
      badges: b.alt ? undefined : [b.house ? `${ordinal(b.house)} house${opts.houseSystem === 'W' ? ' (Whole Sign)' : ''}` : '', b.dignity && b.dignity !== 'peregrine' ? dignityTag(b, DIGNITY_LABEL) : '', b.retro && id !== 'NORTH_NODE' && id !== 'LILITH' ? 'Retrograde' : ''].filter(Boolean),
      disc: { color: DISC[id], icon: BODY_ICON[id] }, switcher: 'planets', chips, parts, dignity,
      people: people.length && !b.alt ? { title: `Also ${BODY_NAME[id]} in ${b.sign}`, list: people } : undefined,
    }
  }

  // ---- angles ----
  if (risingSign) {
    const r = RULER[risingSign], tr = modernRuler(risingSign)
    cards.rising = {
      key: 'rising', title: `${risingSign} rising`, line: `Ascendant ${Math.floor(chart.ascendant % 30)}° ${risingSign}`,
      disc: { color: DISC.RISING, icon: 'ascendant' }, switcher: 'planets',
      chips: byId[r] ? [{ small: 'Chart ruler', label: `${BODY_NAME[r]} ${ordinal(byId[r].house!)}`, icons: [BODY_ICON[r]], card: bodySlug(r) }] : [],
      parts: [
        { head: 'What the rising sign is', icon: 'ascendant', text: lead(ANGLE_GENERAL.ASC), more: { href: '/rising-signs', label: 'All twelve rising signs' } },
        ...(angleIn('ASC', risingSign) ? [{ head: `${risingSign} rising`, sign: risingSign, text: (opts.you && YOU_RISING[risingSign]) || angleIn('ASC', risingSign), more: { href: `/rising-signs/${risingSign.toLowerCase()}`, label: `All about ${risingSign} rising` } }] : []),
        // Owner's own chart: how the Sun sign and the rising sign read together (reading page entry).
        ...(byId.SUN && !byId.SUN.alt && youEntry(`SUN_ASC:${byId.SUN.sign}|${risingSign}`) ? entryParts(youEntry(`SUN_ASC:${byId.SUN.sign}|${risingSign}`)!, `${byId.SUN.sign} Sun with ${risingSign} rising`, 'sun') : []),
      ],
      people: risingPeople.length ? { title: `Also ${risingSign} rising`, list: risingPeople } : undefined,
    }
    const mcSign = chart.midheavenSign
    cards.midheaven = {
      key: 'midheaven', title: `Midheaven in ${mcSign}`, line: 'The top of the chart: career and public life',
      disc: { color: DISC.RISING, icon: 'midheaven' }, chips: [],
      parts: [
        { head: 'What the Midheaven is', icon: 'midheaven', text: lead(ANGLE_GENERAL.MC), more: { href: '/learn/angles', label: 'The four angles of a chart' } }, // review #13, 12/10
        ...(angleIn('MC', mcSign) ? [{ head: `Midheaven in ${mcSign}`, sign: mcSign, text: (opts.you && YOU_MC[mcSign]) || angleIn('MC', mcSign) }] : []),
      ],
    }
    cards['chart-ruler'] = {
      key: 'chart-ruler', title: 'Chart ruler', disc: { color: DISC.RISING, icon: BODY_ICON[r] }, chips: byId[r] ? [{ label: BODY_NAME[r], icons: [BODY_ICON[r]], card: bodySlug(r) }] : [],
      parts: [{ head: 'What it is', text: TERM_TEXT.chartRuler }, ...(byId[r] ? [{ head: `In ${N} chart`, text: `${risingSign} rises, so ${the(r)} rules the chart. ${NS} ${BODY_NAME[r]} is in ${byId[r].sign} in the ${ordinal(byId[r].house!)} house.` + (tr && byId[tr] ? ` Modern astrologers give ${risingSign} to ${BODY_NAME[tr]}, and ${N} ${BODY_NAME[tr]} is in ${byId[tr].sign} in the ${ordinal(byId[tr].house!)} house.` : '') }] : [])],
    }

    // Part of Fortune. Lilly, Christian Astrology II ch 23: Ascendant + Moon - Sun, "whether your
    // Figure be by day or night" (no night reversal). Needs the time, so only inside this block.
    const sun = byId.SUN, moon = byId.MOON
    if (sun && moon) {
      const gap = (((moon.lon - sun.lon) % 360) + 360) % 360 // how far the Moon is ahead of the Sun
      const pof = (chart.ascendant + gap) % 360
      const pSign = signOfLon(pof), pDeg = Math.floor(pof % 30)
      const pHouse = cusps ? houseOfLon(pof, cusps) : null
      fortuneHouse = pHouse
      const lord = RULER[pSign], L = byId[lord]
      cards.fortune = {
        key: 'fortune', title: `Part of Fortune in ${pSign}`, line: `${pDeg}° ${pSign}` + (pHouse ? `, ${ordinal(pHouse)} house` : ''),
        disc: { color: DISC.RISING, text: '⊗' },
        chips: L ? [{ small: 'Its ruler', label: `${BODY_NAME[lord]}${L.house ? ' ' + ordinal(L.house) : ''}`, icons: [BODY_ICON[lord]], card: bodySlug(lord) }] : [],
        parts: [
          { head: 'What the Part of Fortune is', text: lead(ANGLE_GENERAL.POF), more: { href: '/glossary#part-of-fortune', label: 'Part of Fortune in the glossary' } },
          ...(angleIn('POF', pSign) ? [{ head: `Part of Fortune in ${pSign}`, sign: pSign, text: (opts.you && YOU_FORTUNE[pSign]) || angleIn('POF', pSign) }] : []),
          {
            head: `In ${N} chart`,
            text: (gap <= 180 ? `${NS} Moon is ${Math.round(gap)}° ahead of the Sun` : `${NS} Moon is ${Math.round(360 - gap)}° behind the Sun (${Math.round(gap)}° ahead, counting forward)`) + `, so the Part of Fortune sits the same distance on from the Ascendant, at ${pDeg}° ${pSign}` +
              (pHouse ? ` in the ${ordinal(pHouse)} house.` : '.') +
              ` The older method used here takes the same sum for day and night births, and reads the point together with the planet that rules its sign, here ${the(lord)}` +
              (L && L.house ? `, which is in ${L.sign} in the ${ordinal(L.house)} house.` : '.'),
          },
        ],
      }
    }
  }

  // ---- sign cards (every sign that holds a planet or starts a house) ----
  const usedSigns = new Set<string>(bodies.flatMap(b => (b.alt ? [b.sign, b.alt.sign] : [b.sign])))
  if (cusps) for (let h = 1; h <= 12; h++) usedSigns.add(signOfLon(cusps[h]))
  for (const s of usedSigns) {
    const info = hubTx.sign(s), el = ELEMENT_OF[s], inSign = bodies.filter(b => !b.alt && b.sign === s)
    const partDay = bodies.filter(b => b.alt && (b.sign === s || b.alt.sign === s))
    const starts = cusps ? Array.from({ length: 12 }, (_, i) => i + 1).filter(h => signOfLon(cusps[h]) === s) : []
    const facts: string[] = []
    if (inSign.length) facts.push(`${cap(list(inSign.map(b => the(b.id))))} ${inSign.length === 1 ? 'is' : 'are'} in ${s}.`)
    if (partDay.length) facts.push(`${cap(list(partDay.map(b => the(b.id))))} ${partDay.length === 1 ? 'was' : 'were'} in ${s} for part of that day.`)
    if (risingSign === s) facts.push(`${s} is ${N} rising sign.`)
    if (starts.length) facts.push(`${s} starts the ${list(starts.map(ordinal))} house${starts.length > 1 ? 's' : ''}.`)
    cards[s.toLowerCase()] = {
      key: s.toLowerCase(), title: s, line: `${el}, ${MODE_OF[s].toLowerCase()}, ruled by ${BODY_NAME[RULER[s]]}` + (modernRuler(s) ? ` (modern: ${BODY_NAME[modernRuler(s)!]})` : ''),
      disc: { color: GROUP_COLOR[el], icon: signIcon(s) },
      chips: inSign.map(b => ({ label: BODY_NAME[b.id], icons: [BODY_ICON[b.id]], card: bodySlug(b.id) })),
      parts: [
        ...(info ? [{ head: `What ${s} is`, sign: s, text: CARD_SIGN_INTRO[s] ?? lead(info.description), more: { href: `/zodiac-signs/${s.toLowerCase()}`, label: `All about ${s}` } }] : []),
        ...(facts.length ? [{ head: `In ${N} chart`, text: facts.join(' ') }] : []),
      ],
    }
  }

  // ---- house cards ----
  if (cusps) for (let h = 1; h <= 12; h++) {
    const s = signOfLon(cusps[h]), H = hubTx.house(h), inside = ten.filter(b => b.house === h).concat(bodies.filter(b => !TEN.includes(b.id) && b.house === h))
    const r = RULER[s], rb = byId[r], tr = modernRuler(s)
    let mine = `${NS} ${ordinal(h)} house begins at ${s} ${Math.floor(cusps[h] % 30)}°, so ${the(r)} rules it.`
    // Name the two areas the ruler links (review 12/9: "ties the two areas together" was vague).
    if (rb) mine += rb.house === h
      ? ` ${NS} ${BODY_NAME[r]} sits in ${rb.sign} inside this house, so the house's ruler is at home in it.`
      : ` ${NS} ${BODY_NAME[r]} sits in ${rb.sign} in the ${ordinal(rb.house!)} house, which links this house (${HOUSE_KEYS[h]}) with the ${ordinal(rb.house!)} (${HOUSE_KEYS[rb.house!]}).`
    if (tr && byId[tr]) mine += ` Its modern ruler, ${BODY_NAME[tr]}, is in ${byId[tr].sign} in the ${ordinal(byId[tr].house!)} house.`
    mine += inside.length ? ` Inside the house: ${list(inside.map(b => the(b.id)))}.` : ''
    const icp = interceptedIn(cusps, h)
    if (opts.houseSystem === 'W' && houseOfLon(chart.midheaven, cusps) === h) mine += ` In Whole Sign houses the Midheaven is a point, not the start of the 10th, so it can fall in the 9th, 10th or 11th; in ${N} chart it falls in this house.`
    if (icp.length) mine += ` ${list(icp)} ${icp.length > 1 ? 'fit' : 'fits'} entirely inside this house without starting any house of ${icp.length > 1 ? 'their' : 'its'} own. Astrologers call ${icp.length > 1 ? 'these signs' : 'that sign'} intercepted; it happens with uneven houses, more often far from the equator.`
    // A house is named for the sign on its cusp, so readers look there for every planet in that
    // sign. Say where the sign's other planets fall (owner 12/8: Mars in Capricorn, 10th, while
    // the 11th begins later in Capricorn).
    const elsewhere = bodies.filter(b => !b.alt && b.sign === s && b.house && b.house !== h)
    if (elsewhere.length) {
      const byHouse = [...new Set(elsewhere.map(b => b.house!))]
      // Review 12/9: say where the cusp falls relative to the planet, in reading order.
      // "Jupiter is in Pisces too, at 12°, before the 1st house starts at 20°, so it counts in the 12th."
      const one = elsewhere.length === 1
      const who = one
        ? `${cap(the(elsewhere[0].id))} is in ${s} too, at ${Math.floor(elsewhere[0].deg)}°`
        : `${cap(list(elsewhere.map(b => `${the(b.id)} (${Math.floor(b.deg)}°)`)))} are in ${s} too`
      if (byHouse.length === 1) {
        const hh = byHouse[0]
        // The planet's house starts in this same sign: the planet is past that cusp. Otherwise it sits before this house's cusp.
        const where = signOfLon(cusps[hh]) === s
          ? `after the ${ordinal(hh)} house starts at ${Math.floor(cusps[hh] % 30)}°`
          : `before the ${ordinal(h)} house starts at ${Math.floor(cusps[h] % 30)}°`
        mine += ` ${who}, ${where}, so ${one ? 'it counts' : 'they count'} in the ${ordinal(hh)}.`
      } else {
        mine += ` ${who}, in other houses (${list(elsewhere.map(b => `${BODY_NAME[b.id]} in the ${ordinal(b.house!)}`))}).`
      }
    }
    // The readings for what is inside, so the house card reads on its own (owner 12/8): for each
    // planet, the planet in this house, then the planet in its sign. Only the opening is sent here
    // (the full text is on the planet's own card, one tap away via the chip): sending it twice pushed
    // the page data past Next's 128 kB warning.
    const insideParts: VPart[] = inside.filter(b => !b.alt).flatMap(b => {
      const ps: VPart[] = []
      const inHouse = getPlanetInHouse(b.id, h), inSign = getPlanetInSign(b.id, b.sign)
      if (inHouse) ps.push({ head: `${BODY_NAME[b.id]} in the ${ordinal(h)} house`, icon: BODY_ICON[b.id], text: lead(inHouse, 40) })
      if (inSign) ps.push({ head: `${BODY_NAME[b.id]} in ${b.sign}`, sign: b.sign, text: lead(inSign, 40) })
      return ps
    })
    cards[`house-${h}`] = {
      key: `house-${h}`, title: `The ${ordinal(h)} house`, line: HOUSE_KEYS[h], disc: houseDisc(h, s),
      chips: [{ label: s, icons: [signIcon(s)], card: s.toLowerCase() }, ...inside.map(b => ({ label: BODY_NAME[b.id], icons: [BODY_ICON[b.id]], card: bodySlug(b.id) }))],
      parts: [
        ...(H ? [{ head: `What the ${ordinal(h)} house is`, text: CARD_HOUSE_INTRO[h] ?? lead(H.description), more: { href: `/astrology-houses/${h}`, label: `All about the ${ordinal(h)} house` } }] : []),
        { head: `In ${N} chart`, text: mine },
        ...(youEntry(`HOUSE:${h}|${s}`) ? entryParts(youEntry(`HOUSE:${h}|${s}`)!, `${s} on the ${ordinal(h)}`, undefined, s) : []),
        ...insideParts,
        ...(!inside.length && H?.emptyHouse ? [{ head: 'An empty house', text: lead(H.emptyHouse, 40) }] : []),
      ],
    }
  }

  // ---- aspect cards ----
  for (const x of aspects) {
    const A = ASPECTS[x.type], an = BODY_NAME[x.a], bn = BODY_NAME[x.b]
    const libPair = aspectTx.pairText(x.type, x.a, x.b)  // aspect texts from the database (family 3, 12/9)
    const pairText = libPair ? libPair
      : `${cap(the(x.a))} carries ${ROLE[x.a]}; ${the(x.b)} carries ${ROLE[x.b]}. In ${N} chart ${art(x.type)} joins them. ${NATURE_LINE[A.nature]}`
    cards[x.key] = {
      key: x.key, title: `${an} ${x.type} ${bn}`, line: x.loose ? `${NATURE_SAY[A.nature]}, close all day` : `${NATURE_SAY[A.nature]}, ${x.orb.toFixed(1)}° from exact`,
      disc: { color: DISC.RISING, icon: x.type as IconName },
      chips: [{ label: an, icons: [BODY_ICON[x.a]], card: bodySlug(x.a) }, { label: bn, icons: [BODY_ICON[x.b]], card: bodySlug(x.b) }],
      parts: [
        { head: `What ${art(x.type)} is`, icon: x.type as IconName, text: lead(aspectTx.byType[x.type].description), more: { href: `/astrology-aspects/${x.type}`, label: `All about the ${x.type}` } },
        ...(youEntry(`${x.a}|${x.type}|${x.b}`)
          ? entryParts(youEntry(`${x.a}|${x.type}|${x.b}`)!, `${an} and ${bn}`, BODY_ICON[x.a])
          : [{ head: `${an} and ${bn}`, icon: BODY_ICON[x.a], text: pairText }]),
      ],
    }
  }

  // ---- elements, modalities, polarity ----
  const GROUP_DEF: { name: VGroup['name']; noun: string; members: string[]; of: (s: string) => string }[] = [
    { name: 'Elements', noun: 'element', members: ['Fire', 'Earth', 'Air', 'Water'], of: s => ELEMENT_OF[s] },
    { name: 'Modalities', noun: 'mode', members: ['Cardinal', 'Fixed', 'Mutable'], of: s => MODE_OF[s] },
    { name: 'Polarity', noun: 'side', members: ['Active', 'Receptive'], of: s => (['Fire', 'Air'].includes(ELEMENT_OF[s]) ? 'Active' : 'Receptive') },
  ]
  // Every way the day could fall: one set of signs, doubled for each body that changed sign.
  const worlds = unsettled.reduce<string[][]>((w, b) => w.flatMap(x => [[...x, b.sign], [...x, b.alt!.sign]]), [settled.map(b => b.sign)])
  const groups: VGroup[] = GROUP_DEF.map(g => {
    const each = worlds.map(w => g.members.map(m => w.filter(s => g.of(s) === m).length))
    return { name: g.name, members: g.members.map((m, i) => {
      const ns = each.map(c => c[i])
      // "Dominant" needs a real lead: on top, and shared by no more than half the group
      // (two of four elements can tie for strongest; three of four, or 5/5 polarity, is no lead).
      const leads = (c: number[]) => c[i] === Math.max(...c) && c.filter(v => v === Math.max(...c)).length <= g.members.length / 2
      return { m, n: Math.min(...ns), max: Math.max(...ns), status: ns.every(n => n === 0) ? 'lacking' : each.every(leads) ? 'dominant' : '' }
    }) }
  })
  GROUP_DEF.forEach((g, gi) => g.members.forEach(m => {
    const { max, status: st } = groups[gi].members.find(x => x.m === m)!
    const ps = settled.filter(b => g.of(b.sign) === m), n = ps.length
    const maybe = unsettled.filter(b => g.of(b.sign) === m || g.of(b.alt!.sign) === m)
    const maybeText = maybe.length ? ` ${cap(list(maybe.map(b => the(b.id))))} changed sign that day and could add ${maybe.length === 1 ? 'one' : 'to it'}.` : ''
    const bySign = Array.from(new Set(ps.map(b => b.sign))).map(s => `${list(ps.filter(b => b.sign === s).map(b => the(b.id)))} in ${s}`)
    let t: string
    if (!n && max) t = `None of ${N} ten planets were in ${m} signs all day.${maybeText}`
    else if (!n) t = `None of ${N} ten planets are in ${m} signs. Astrologers read a missing ${g.noun} as something a person looks for in other people, or works at on purpose, rather than something that comes without trying.`
    else {
      t = `${WORD[n]} of ${N} ten planets ${n === 1 ? 'is' : 'are'} in ${m} signs: ${list(bySign)}.${maybeText}`
      if (max > n && st !== 'dominant') t += ''
      else if (g.name === 'Polarity') t += st === 'dominant' ? ` So the chart tilts ${m.toLowerCase()}: ${m === 'Active' ? 'more outgoing, quicker to engage and express.' : 'more inward, steadier and slower to show its hand.'}` : ' The other side carries more of the chart.'
      else if (st === 'dominant') t += ` That makes ${m} the strongest ${g.noun} in the chart, the one that colors most of it.`
      else if (n === 1) t += ` With only one planet here, ${m} is one of the quieter notes in the chart, but that one planet carries all of it.`
      else t += ' That is a middle share, present without running the show.'
    }
    const also: string[] = []
    if (risingSign && g.of(risingSign) === m) also.push(`the rising sign, ${risingSign}`)
    bodies.filter(b => !TEN.includes(b.id) && g.of(b.sign) === m).forEach(b => also.push(`${theName(b.id)} in ${b.sign}`))
    if (also.length) t += ` Also here: ${list(also)}.`
    cards[m.toLowerCase()] = {
      key: m.toLowerCase(), title: m, line: max > n ? `${WORD[n]} ${max === n + 1 ? 'or' : 'to'} ${WORD[max].toLowerCase()} of 10 planets` : `${WORD[n]} of 10 planets`, disc: { color: GROUP_COLOR[m], mark: m }, switcher: g.name,
      chips: [...(st ? [{ label: st === 'lacking' ? 'Lacking' : 'Dominant', tone: st } as VChip] : []), ...ps.map(b => ({ label: BODY_NAME[b.id], small: b.sign, icons: [BODY_ICON[b.id]], card: bodySlug(b.id) }))],
      ring: m,
      parts: [
        { head: `What ${m} is`, text: GROUP_TEXT[m][0] },
        { head: `The ${m} signs`, text: GROUP_TEXT[m][1] },
        { head: `In ${N} chart`, text: t },
      ],
    }
  }))

  // ---- numerology ----
  const [Y, M, D] = opts.birthDate.slice(0, 10).split('-').map(Number)
  const thisYear = new Date().getUTCFullYear()
  const numbers: VNumber[] = []
  const addNum = (key: string, label: string, value: number, from: string, how: string) => {
    // A master Personal Year is written with its root, as most numerologists do (11/2, 22/4, 33/6;
    // owner 12/9): it is still one step of the 1 to 9 cycle, a stronger form of that step.
    const root = key === 'personal-year' && value > 9 ? reduce(digits(value)) : null
    const shown = root ? `${value}/${root}` : String(value)
    numbers.push({ key, name: label, value, ...(root ? { shown } : {}), keyword: NUM_KEYWORD[value] ?? '' })
    let mean = NUM_MEANING[value] ?? ''
    if (key === 'personal-year' && YEAR_THEME[value]) mean = `For ${opts.you ? 'you' : name}, numerologists read ${thisYear} as ${YEAR_THEME[value]}. ${mean}` // a reading, not a forecast
    if (root) mean += ` ${value === 11 ? 'An' : 'A'} ${value} year is a stronger form of a ${root} year, ${YEAR_THEME[root]}, so that plainer theme runs underneath it.${value === 33 ? ' A 33 year is rare: it needs every part of the sum to be a master number.' : ''}`
    cards[key] = {
      key, title: `${label} ${shown}`, line: from, disc: { color: DISC.RISING, text: String(value) }, switcher: 'numbers', chips: [],
      parts: [
        { head: `What the ${label.toLowerCase()} number is`, text: NUM_WHAT[key] },
        { head: 'How it is worked out', text: how },
        { head: `The number ${value}`, text: mean },
      ],
    }
  }
  if (Y && M && D) {
    const rm = reduce(M), rd = reduce(D), ry = reduce(digits(Y)), lp = reduce(rm + rd + ry)
    addNum('life-path', 'Life Path', lp, 'From the birth date',
      `The birth date is reduced part by part: the month ${M} gives ${rm}, the day ${D} gives ${rd}, and the year ${Y} adds up to ${digits(Y)}, which gives ${ry}. Together, ${rm} + ${rd} + ${ry} = ${rm + rd + ry}${rm + rd + ry !== lp ? `, which reduces to ${lp}` : ''}.`)
  }
  const birthName = opts.birthName?.trim()
  if (birthName && /[A-Za-z]/.test(birthName)) {
    const L = lettersOf(birthName), letters = L.replace(/ /g, '').split('')
    const total = letters.reduce((a, c) => a + letterValue(c), 0)
    addNum('destiny', 'Destiny', reduce(total), 'From the full birth name',
      `The birth name is ${birthName}. Each letter has a value from 1 to 9 (A is 1, B is 2, through I is 9, then J starts again at 1). All ${letters.length} letters add up to ${total}, which reduces to ${reduce(total)}.`)
    const vowels = letters.filter(c => 'AEIOU'.includes(c)), vt = vowels.reduce((a, c) => a + letterValue(c), 0)
    if (vowels.length) addNum('soul-urge', 'Soul Urge', reduce(vt), 'From the vowels in the birth name',
      `The vowels in ${birthName} (${vowels.join(', ')}) add up to ${vt}, which reduces to ${reduce(vt)}. Y is counted as a consonant here.`)
    const parts = L.split(' ').filter(Boolean).map(w => reduce(w.split('').filter(c => !'AEIOU'.includes(c)).reduce((a, c) => a + letterValue(c), 0)))
    const ps = reduce(parts.reduce((a, b) => a + b, 0))
    addNum('personality', 'Personality', ps, 'From the consonants in the birth name',
      `Each name is reduced first: the consonants give ${parts.join(', ')}, and ${parts.join(' + ')} = ${parts.reduce((a, b) => a + b, 0)}${parts.reduce((a, b) => a + b, 0) !== ps ? `, which reduces to ${ps}` : ''}.`)
  }
  if (M && D) {
    const ty = reduce(digits(thisYear)), py = reduce(reduce(M) + reduce(D) + ty)
    addNum('personal-year', 'Personal Year', py, `For ${thisYear}`,
      `The birth month ${M} and day ${D} reduce to ${reduce(M)} and ${reduce(D)}. The year ${thisYear} reduces to ${ty}. Together, ${reduce(M)} + ${reduce(D)} + ${ty} = ${reduce(M) + reduce(D) + ty}${reduce(M) + reduce(D) + ty !== py ? `, which reduces to ${py}` : ''}.`)
  }

  // ---- at a glance tiles + term cards ----
  const tiles: VTile[] = []
  const sun = byId.SUN, moon = byId.MOON
  if (hasTime && sun?.house) {
    // The real horizon, not the house number (Whole Sign houses 7 to 12 can dip below it).
    const day = isDayChart(sun.lon, chart.ascendant) === true
    const when = opts.birthTime ? formatBirthTime(opts.birthTime) : ''
    tiles.push({ label: 'Born', value: day ? 'Day chart' : 'Night chart', card: 'day-night' })
    cards['day-night'] = {
      key: 'day-night', title: day ? 'Day chart' : 'Night chart', disc: { color: day ? DISC.SUN : DISC.MOON, icon: day ? 'sun' : 'moon' }, chips: [],
      parts: [{ head: 'What it is', text: day ? TERM_TEXT.day : TERM_TEXT.night, more: { href: '/glossary#day-and-night-charts', label: 'Day and night charts in the glossary' } }, { head: `In ${N} chart`, text: `At ${when} in ${opts.birthCity} the Sun was ${day ? 'above' : 'below'} the horizon, in the ${ordinal(sun.house)} house.` }],
    }
  }
  if (sun && moon) {
    const el = (((moon.lon - sun.lon) % 360) + 360) % 360
    const phaseAt = (e: number) => PHASES.find(p => e < p[0]) ?? PHASES[PHASES.length - 1]
    const ph = phaseAt(el)
    // No birth time: only if the phase was the same from midnight to midnight.
    const held = !spans || [spans.MOON.start - spans.SUN.start, spans.MOON.end - spans.SUN.end].every(d => phaseAt(((d % 360) + 360) % 360) === ph)
    // Named as a phase ('New Moon phase'): 'New Moon' alone reads as Sun and Moon together.
    if (held) tiles.push({ label: 'Moon phase', value: `${ph[1]} phase`, card: 'moon-phase' })
    if (held) cards['moon-phase'] = {
      key: 'moon-phase', title: `${ph[1]} phase`, disc: { color: DISC.MOON, icon: 'moon' }, chips: [],
      parts: [{ head: 'What it is', text: TERM_TEXT.phase, more: { href: '/glossary#moon-phase', label: 'Moon phase in the glossary' } }, { head: `In ${N} chart`, text: hasTime ? (el <= 180 ? `The Moon was about ${Math.round(el)}° ahead of the Sun. ${ph[2]}` : `The Moon was about ${Math.round(360 - el)}° behind the Sun, heading toward the next New Moon. ${ph[2]}`) : `The Moon was in this phase all day. ${ph[2]}` }],
    }
  }
  const stel = SIGN_NAMES.map(s => ({ s, ps: settled.filter(b => b.sign === s) })).filter(x => x.ps.length >= 3)
  if (stel.length) {
    tiles.push({ label: 'Stellium', value: stel.map(x => `${WORD[x.ps.length]} in ${x.s}`).join(', '), card: 'stellium' })
    cards.stellium = {
      key: 'stellium', title: 'Stellium', disc: { color: GROUP_COLOR[ELEMENT_OF[stel[0].s]], icon: signIcon(stel[0].s) },
      chips: stel.flatMap(x => x.ps.map(b => ({ label: BODY_NAME[b.id], small: x.s, icons: [BODY_ICON[b.id]], card: bodySlug(b.id) }))),
      parts: [
        { head: 'What it is', text: TERM_TEXT.stellium },
        // 12/8: say where the cluster sits and what its sign brings, not only who is in it.
        { head: `In ${N} chart`, text: stel.map(x => {
          const hs = [...new Set(x.ps.map(b => b.house).filter(Boolean))] as number[]
          const where = !hs.length ? '' : hs.length === 1 ? ` All of them sit in the ${ordinal(hs[0])} house (${HOUSE_KEYS[hs[0]]}), so that part of life gets the weight too.` : ` They spread over the ${list(hs.sort((p, q) => p - q).map(ordinal))} houses.`
          return `${WORD[x.ps.length]} planets in ${x.s}: ${list(x.ps.map(b => the(b.id)))}.${where}`
        }).join(' ') },
        // Review 3 (owner 12/9, STYLE 10): the "all together" reading lives here, so each planet's own
        // text can keep to its own job. Plain, built from the cluster, the rising sign and the opposite sign.
        ...stel.map(x => {
          const you = !!opts.you, them = you ? 'you' : 'them'
          const jobs = x.ps.map(b => STELLIUM_JOB[b.id]?.(you)).filter(Boolean) as string[]
          const opp = SIGN_NAMES[(SIGN_NAMES.indexOf(x.s as never) + 6) % 12]
          const rise = risingSign && risingSign !== x.s ? ` People meet ${N} ${risingSign} rising first; the ${x.s} side is what they find once they know ${them}.` : ''
          return { head: `${x.s}, ${WORD[x.ps.length].toLowerCase()} times over`, sign: x.s,
            text: `${STELLIUM_SIGN[x.s]}${jobs.length ? ` In ${N} chart it runs through ${list(jobs)}.` : ''}${rise} The quiet side is usually the opposite sign, ${opp}: ${STELLIUM_OPP[opp]}.`,
            more: { href: `/zodiac-signs/${x.s.toLowerCase()}`, label: `All about ${x.s}` } }
        }),
      ],
    }
  }
  // The Kite (owner 12/13): a Grand Trine plus a fourth planet opposite one corner and sextile the other two.
  // It was on the old reading page and got left behind when that page folded into this one (12/8). Reader's
  // own chart only (its text is a "you" entry), timed charts only, from the same aspects the wheel draws.
  let kite: CelebView['kite'] = null
  const kiteEntry = hasTime ? youEntry('PATTERN:kite') : null
  if (kiteEntry) {
    const has = (p: string, t: string, q: string) => aspects.some(x => x.type === t && ((x.a === p && x.b === q) || (x.a === q && x.b === p)))
    const ids = settled.map(b => b.id)
    outer: for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = j + 1; k < ids.length; k++) {
      const [p, q, r] = [ids[i], ids[j], ids[k]]
      if (!(has(p, 'trine', q) && has(q, 'trine', r) && has(p, 'trine', r))) continue
      for (const tip of ids) {
        if (tip === p || tip === q || tip === r) continue
        for (const [o, s1, s2] of [[p, q, r], [q, p, r], [r, p, q]]) {
          if (has(tip, 'opposition', o) && has(tip, 'sextile', s1) && has(tip, 'sextile', s2)) { kite = { corners: [o, s1, s2], tip }; break outer }
        }
      }
    }
  }
  if (kite && kiteEntry) {
    const [o, s1, s2] = kite.corners, tip = byId[kite.tip]
    const els = [...new Set(kite.corners.map(id => ELEMENT_OF[byId[id].sign]))]
    cards.kite = {
      key: 'kite', title: 'Kite', disc: { color: els.length === 1 ? GROUP_COLOR[els[0]] : DISC.SUN, icon: 'kite' },
      chips: [...kite.corners, kite.tip].map(id => ({ label: BODY_NAME[id], small: byId[id].sign, icons: [BODY_ICON[id]], card: bodySlug(id) })),
      parts: [
        // Two short lines, the triangle then the tip (owner 12/15: easier on the eyes than one dense paragraph).
        { head: 'In your chart', text: `The triangle: ${oxford(kite.corners.map(id => `${the(id)} in ${byId[id].sign}`))}${els.length === 1 ? `, all ${els[0].toLowerCase()} signs` : ''}.\n\nThe tip: ${the(kite.tip)} in ${tip.sign}${tip.house ? `, in the ${ordinal(tip.house)} house (${HOUSE_KEYS[tip.house]})` : ''}. It sits opposite ${the(o)} and links to ${the(s1)} and ${the(s2)}.` },
        ...entryParts(kiteEntry, 'Your Kite'), // not "What ...": CardSheet folds those as general explainers
      ],
    }
  }
  // No "Strongest element" tile: the Elements list right below already marks it (design review #15, owner 12/10).
  if (cards.midheaven) tiles.push({ label: 'Midheaven', value: chart.midheavenSign, card: 'midheaven' })
  if (cards.fortune) tiles.push({ label: 'Part of Fortune', value: cards.fortune.title.replace('Part of Fortune in ', ''), card: 'fortune' })
  const retro = ten.filter(b => b.retro)
  tiles.push({ label: 'Retrograde', value: retro.length ? list(retro.map(b => BODY_NAME[b.id])) : 'None', card: 'retrograde' })
  cards.retrograde = {
    key: 'retrograde', title: 'Retrograde planets', disc: { color: DISC.RISING, icon: 'mercury' },
    chips: retro.map(b => ({ label: BODY_NAME[b.id], icons: [BODY_ICON[b.id]], card: bodySlug(b.id) })),
    parts: [{ head: 'What it is', text: TERM_TEXT.retro, more: { href: '/glossary#retrograde', label: 'Retrograde in the glossary' } }, { head: `In ${N} chart`, text: retro.length ? `${cap(list(retro.map(b => the(b.id))))} ${retro.length === 1 ? 'was' : 'were'} retrograde at birth.` : `None of ${N} ten planets were retrograde at birth, so every one of them was moving forward.` }],
  }

  // ---- birth time tier ----
  let tier: VTier | null = null
  if (!hasTime) {
    tier = { tier: 'No time', rodden: null, meaning: null, url: null }
    cards['birth-time'] = {
      key: 'birth-time', title: 'No reliable birth time', disc: { color: DISC.RISING, text: '?' }, chips: [],
      parts: [{ head: 'What that changes', text: TERM_TEXT.noTime }],
    }
  } else {
    const r = opts.tierSource?.rating ?? null
    tier = { tier: r ?? 'Unrated', rodden: r, meaning: opts.tierSource?.meaning ?? null, url: opts.tierSource?.url ?? null, collector: opts.tierSource?.collector ?? null }
    const tierLine = 'Letters say how good the evidence for a birth time is, from AA down to DD. AA is a birth record. A is given from memory by the person or someone close. B is from a biography. C needs caution: the source is unknown, the time was adjusted, or something casts doubt on it. DD means the reports conflict or can’t be confirmed. They are Rodden ratings, the scale Astro-Databank uses. A letter never says how exact a time is, and some records were rounded.'
    cards['birth-time'] = {
      key: 'birth-time', title: r ? `Birth time rated ${r}` : 'Birth time, not yet rated', disc: { color: DISC.RISING, text: r ?? '?' }, chips: [],
      parts: [
        { head: 'What the letters mean', text: tierLine },
        { head: `${NS} time`, text: `${opts.you ? 'You were' : name + ' was'} born at ${formatBirthTime(opts.birthTime!).replace(/\.$/, '')}. ${r ? RATING_SENTENCE[r] : 'The source of this time has not been checked yet.'}` },
      ],
    }
  }

  // A visitor's own time is theirs to know; it carries no grade.
  if (opts.you && hasTime) { tier = null; delete cards['birth-time'] }

  // ---- hero chips ----
  const bigThree: CelebView['bigThree'] = []
  if (sun) bigThree.push({ card: 'sun', label: `${either(sun)} Sun`, sign: either(sun), disc: { color: DISC.SUN, icon: 'sun' } })
  if (moon) bigThree.push({ card: 'moon', label: `${either(moon)} Moon`, sign: either(moon), disc: { color: DISC.MOON, icon: 'moon' } })
  const signChanges = bodies.filter(b => b.alt).map(b => ({ id: b.id, name: BODY_NAME[b.id], noon: b.sign, alt: b.alt!.sign, when: b.alt!.when }))
  if (risingSign) bigThree.push({ card: 'rising', label: `${risingSign} rising`, sign: risingSign, disc: { color: DISC.RISING, icon: 'ascendant' } })


  // ---- what stands out (from the old reading page, 12/8): planets on an angle first, then the
  // tightest aspects that aren't generational (Uranus, Neptune, Pluto with each other). Max 6.
  const SLOW3 = new Set(['URANUS', 'NEPTUNE', 'PLUTO'])
  const standsOut: NonNullable<CelebView['standsOut']> = []
  if (hasTime && cusps) for (const b of ten) for (const [ang, lon, label] of [['ASC', chart.ascendant, 'Ascendant'], ['MC', chart.midheaven, 'Midheaven']] as const) {
    let d = Math.abs(b.lon - lon); if (d > 180) d = 360 - d
    if (d <= 5) standsOut.push({ card: bodySlug(b.id), title: `${BODY_NAME[b.id]} on the ${label}`, note: `${Math.round(d * 10) / 10}° from the ${ang === 'ASC' ? 'rising degree, the chart’s most personal point' : 'top of the chart, its most public point'}`, icons: [BODY_ICON[b.id]] })
  }
  // A stellium (three or more planets in one sign; its card is built above). Design review #1, 12/10.
  if (cards.stellium) for (const x of stel) {
    const hs = [...new Set(x.ps.map(b => b.house).filter(Boolean))] as number[]
    standsOut.push({
      card: 'stellium',
      title: `${WORD[x.ps.length]} planets in ${x.s}${hs.length === 1 ? `, ${ordinal(hs[0])} house` : ''}`,
      note: `A stellium: ${list(x.ps.map(b => BODY_NAME[b.id]))} share the sign`,
      icons: [signIcon(x.s)],
    })
  }
  // The Kite (its card is built above): right after the stellium, the other shape made of several planets.
  if (kite && cards.kite) standsOut.push({
    card: 'kite',
    title: `A Kite, with ${the(kite.tip)} at the tip`,
    // One disc like every other row (owner 12/15): the kite shape in the triangle's element color.
    note: (() => { const els = [...new Set(kite.corners.map(id => ELEMENT_OF[byId[id].sign]))]; return `Three ${els.length === 1 ? `${els[0].toLowerCase()} ` : ''}planets in a triangle, with ${the(kite.tip)} pulling it into action` })(),
    icons: ['kite'],
  })
  // Strongest placements (review 12/9): a planet in its own sign or exalted, angular houses first
  // (1st, 4th, 7th, 10th), at most three. Then any element with no planets in it.
  const ANGULAR = new Set([1, 4, 7, 10])
  const strong = settled.filter(b => b.dignity === 'rulership' || b.dignity === 'exaltation')
    .sort((p, q) => Number(ANGULAR.has(q.house ?? 0)) - Number(ANGULAR.has(p.house ?? 0)))
  for (const b of strong.slice(0, 3)) {
    const angular = b.house != null && ANGULAR.has(b.house)
    standsOut.push({
      card: bodySlug(b.id),
      // Mercury in Virgo holds both (dignity2): say so here too, as the tag and card do (owner 12/10).
      title: `${BODY_NAME[b.id]} ${b.dignity2 === 'exaltation' ? 'at home and exalted' : b.dignity === 'exaltation' ? 'exalted' : 'at home'} in ${b.sign}${b.house ? `, ${ordinal(b.house)} house` : ''}`,
      note: `${b.dignity2 === 'exaltation' ? 'Both of the strongest standings' : b.dignity === 'exaltation' ? 'The second strongest standing' : 'The strongest standing'}${angular ? ', in one of the four angular houses' : ''}`,
      icons: [BODY_ICON[b.id]],
    })
  }
  for (const m of groups[0].members.filter(x => x.status === 'lacking')) {
    standsOut.push({ card: m.m.toLowerCase(), title: `No planets in ${m.m}`, note: `None of the ten planets are in ${m.m.toLowerCase()} signs`, icons: [`${m.m.toLowerCase()}-mark` as IconName] })
  }
  // Without a birth time every aspect is a 'held all day' one: use those, and say so (12/8).
  for (const x of [...aspects].filter(x => !(SLOW3.has(x.a) && SLOW3.has(x.b)) && x.orb < 2 && (!x.loose || !hasTime)).sort((p, q) => p.orb - q.orb)) {
    if (standsOut.length >= 6) break
    const first = !standsOut.some(f => f.note.includes('tightest'))
    standsOut.push({ card: x.key, title: `${BODY_NAME[x.a]} ${x.type} ${BODY_NAME[x.b]}`, note: x.loose ? `Held all day, whatever the birth time${first ? '; the tightest of these' : ''}` : `${x.orb.toFixed(1)}° from exact${first ? ', the tightest of these' : ''}`, icons: [BODY_ICON[x.a], x.type as IconName, BODY_ICON[x.b]] })
  }

  return {
    name, hasTime, asc: hasTime ? chart.ascendant : null, mc: hasTime ? chart.midheaven : null, cusps, risingSign, day,
    bodies, aspects, groups, numbers, tiles, bigThree, signChanges, tier, cards, noAds: opts.frontPageSkip, fortuneHouse, standsOut,
    ...(kite ? { kite } : {}),
    ...(hasTime && lilithLon != null ? { lilith: Math.round(lilithLon * 1000) / 1000 } : {}),
  }
}
