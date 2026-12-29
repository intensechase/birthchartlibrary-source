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
import { cardTexts } from './card-words'
import type { Entry } from '@/lib/content/you'
import { youTexts } from '@/lib/content/you'
import { useCombined, isRewritten } from '@/lib/content/voice'
import { ASPECTS, ASPECT_ORDER, natalOrb } from '@/lib/interpretations/aspects'
import { query } from '@/lib/db'
import { FRONT_PAGE_OK_SQL, QUALITY_BIO_SQL } from '@/lib/celebrities'
import { formatBirthTime } from '@/lib/format-birth'
import { sunSkyLine } from '@/lib/reading/sun-sky'
import { RATING_SENTENCE, VERIFIED_RATINGS } from '@/lib/birth-time-source'
import type { IconName } from '@/lib/icons/paths'
import { aspectAllDay, daySpans, degreeAllDay, roughSpans, signAt, type Span } from '@/lib/day-span'
import {
  SIGN_NAMES, ELEMENT_OF, MODE_OF, DISC, GROUP_COLOR, BODY_ORDER, TEN, BODY_NAME, BODY_ICON,
  bodySlug, signIcon, ordinal, HOUSE_KEYS, BODY_KEYS, houseDisc, interceptedIn, isWholeSignCusps, toWholeSign,
} from './astro'
import {
  type Dignity, RULER, modernRuler, EXALT, DIGNITY_LABEL, TRIPLICITY, isDayChart, NUM_KEYWORD, PHASES,
} from './texts'
import { dignityTag } from './dignity-tag'
import { chartLines, type Lines } from './lines'
import { shortName, friendName } from '@/lib/short-name'
import { angleAspects, onAngle, type AngleAspect } from './angle-aspects'

// ---------- view types (plain JSON, passed as props) ----------
// alt: with no birth time, the other sign this body held on the birth day (it changed sign that day).
export interface VBody { id: string; sign: string; deg: number; lon: number; house: number | null; retro: boolean; dignity: Dignity | null; dignity2?: Dignity | null; alt?: { sign: string; when: 'earlier' | 'later' }; noDeg?: true }
export interface VLink { href: string; label: string }
// whole: shown in full, without Read more (personal charts, texts rewritten in the current voice; site review #4, 12/26).
export interface VPart { head: string; icon?: IconName; sign?: string; text: string; more?: VLink; dig?: boolean; whole?: true }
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
  sect: string | null // the day/night chart sentence (card_text 'sect'), for lib/reading/build.ts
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
// The three slow planets: aspects among them are generational, shared by everyone born that year or so.
const SLOW3 = new Set(['URANUS', 'NEPTUNE', 'PLUTO'])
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
// STYLE 1: the Oxford comma, everywhere a card lists things.
const list = (a: string[]) => (a.length > 2 ? a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1] : a.join(' and '))
const the = (id: string) => (id === 'SUN' || id === 'MOON' || id === 'NORTH_NODE' ? 'the ' + BODY_NAME[id] : BODY_NAME[id])
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const art = (w: string) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w // "an opposition", "a trine"
const possessive = (name: string) => (name.endsWith('s') ? name + '’' : name + '’s')
// The house topics as a phrase: "money, values, and belongings".
// What a house covers, said plainly after "the house of" in card prose (12/20: was the HOUSE_KEYS label list, which read
// as a stock list on every card and put "health" and "endings" into readings). HOUSE_KEYS stays as the short label.
const HOUSE_PHRASE = ['', 'the self and first impressions', 'money, belongings, and self-worth', 'talk, siblings, and the neighborhood',
  'home and roots', 'fun, romance, and making things', 'daily work and routines', 'partners and one-on-one ties',
  'shared money and trust', 'travel, belief, and big ideas', 'career and reputation', 'friends, groups, and hopes',
  'solitude and what stays private']
const topics = (h: number) => HOUSE_PHRASE[h]
// The element articles (blog, refreshed 12/7) behind each element card's "The X signs" section (owner 12/20).
const ELEMENT_ARTICLE: Record<string, string> = { Fire: 'fire-signs-aries-leo-sagittarius', Earth: 'earth-signs-taurus-virgo-capricorn', Air: 'air-signs-gemini-libra-aquarius', Water: 'water-signs-cancer-scorpio-pisces' }
const slugOf = (s: string) => s.toLowerCase().replace(/ /g, '-')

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
  // One set of line sentences for both house systems, so a gap report sees every key either asks for.
  opts = { ...opts, lines: opts.lines ?? await chartLines({ you: opts.you, name: opts.name }) }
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
  // The person has died: no card about the current year (owner 12/29).
  died?: boolean
  // 'W' = the chart's houses are Whole Sign (built by buildCelebView for the switch).
  houseSystem?: 'P' | 'W'
  // Personal charts: texts in the current voice are shown whole. House cards keep the fold: they repeat the planets' texts.
  wholeReadings?: boolean
  // The meaning sentences behind the code-built lines (lib/redesign/lines.ts). Made once per chart.
  lines?: Lines
}): Promise<CelebView> {
  const { name, slug, chart } = opts
  const lines = opts.lines ?? await chartLines({ you: opts.you, name })
  const CT = await cardTexts() // the written card texts (site_texts card_text)
  const say = (key: string) => { const t = lines.get(key); return t ? ' ' + t : '' }
  // Weakest and best signs as line keys (sets G and W): "line.strong.mars.capricorn".
  const strongKey = (b: VBody) => `line.${b.dignity === 'rulership' || b.dignity === 'exaltation' ? 'strong' : 'weak'}.${bodySlug(b.id)}.${b.sign.toLowerCase()}`
  const hasTime = !!opts.birthTime
  const N = opts.you ? 'your' : possessive(name)
  const NS = cap(N)  // at the start of a sentence
  // On the reader's own chart the placement readings speak to them (STYLE: "you" for the reader's own
  // chart; lib/reading/planet-text.ts, 252 texts). Elsewhere, and where no "you" text exists (outer
  // planets in signs are generational), the third-person library text.
  // Library texts come from the database (phase 2 step 4, 12/9); the "you" texts switch in a later family.
  const [libSign, libHouse, aspectTx, angleTx, youTx, hubTx, combos] = await Promise.all([readings('planet_sign'), readings('planet_house'), aspectTexts(), readings('angle_sign'), youTexts(), hubTexts(), readings('combined')])
  // "You" texts + reading entries from the database (family 5, 12/9), same maps and keys as the old code copy.
  const { ENTRIES, YOU_IN_SIGN, YOU_IN_HOUSE, YOU_ON_ANGLE, YOU_RISING, YOU_MC, YOU_FORTUNE } = youTx
  // Angle library texts from the database (family 4, 12/9): sign NULL = what the angle is; with a sign = the angle in that sign.
  const ANGLE_GENERAL = { ASC: angleTx.text({ planet: 'ASC' }), MC: angleTx.text({ planet: 'MC' }), POF: angleTx.text({ planet: 'POF' }) }
  const angleIn = (angle: string, sign: string) => angleTx.text({ planet: angle, sign })
  const getPlanetInSign = (id: string, sign: string) => (opts.you && YOU_IN_SIGN[`${id}_${sign}`]) || libSign.text({ planet: id, sign })
  const getPlanetInHouse = (id: string, house: number) => (opts.you && YOU_IN_HOUSE[`${id}_H${house}`]) || libHouse.text({ planet: id, house })
  // Sign + house combo (owner 12/15, Sun session III: "replace"): on a planet's own card the combo takes the house
  // text's place, but only once the combo is rewritten in the new voice (both voices are written together, so a
  // you_text on the row is the signal). House cards and panels keep the house text, which sits under any sign.
  // Only combos listed as rewritten show; the rest wait (owner 12/24, lib/content/voice.ts).
  const getCombo = (id: string, sign: string, house: number) => {
    if (!useCombined(id, sign, house)) return ''
    const r = combos.get({ planet: id, sign, house })
    return r?.you_text ? (opts.you ? r.you_text : r.description ?? '') : ''
  }
  // The reader's own chart also gets the reading page's entries (lib/reading/entries.ts, 'you' voice):
  // aspects, the sign on each house, Sun with rising. Each becomes the reading (12/8: the reading page folds into
  // the chart page). "In short" / "Watch for" were retired 12/9 and their columns dropped 12/11 (migration 0023).
  const whole = (key: string): { whole?: true } => (opts.wholeReadings && isRewritten(key) ? { whole: true } : {})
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

  // ---- aspects to the rising point and the Midheaven (owner 12/28; lib/redesign/angle-aspects.ts) ----
  // Personal charts, and celebrities whose birth time has a real source: a few minutes' error changes which ones appear.
  const goodTime = hasTime && (slug === 'your-chart' || (VERIFIED_RATINGS as readonly string[]).includes(opts.tierSource?.rating ?? ''))
  const angleText = (id: string, type: string, ang: 'ASC' | 'MC') => (opts.you ? youEntry(`${id}|${type}|${ang}`)?.text : aspectTx.pairText(type, id, ang)) ?? ''
  const angleOf = (ang: 'ASC' | 'MC', lon: number) => ({
    on: hasTime ? onAngle(ten, lon) : [],
    near: goodTime ? angleAspects(ten, lon, (id, type) => !!angleText(id, type, ang)) : [],
  })
  const angles = { ASC: angleOf('ASC', chart.ascendant), MC: angleOf('MC', chart.midheaven) }
  const ANGLE_CARD = { ASC: { card: 'rising', label: 'rising sign', icon: 'ascendant' as IconName }, MC: { card: 'midheaven', label: 'Midheaven', icon: 'midheaven' as IconName } }
  // On a planet's card: a link to the reading. On the angle's card: a link back to each planet.
  const planetAngleChips = (id: string): VChip[] => (['ASC', 'MC'] as const).flatMap(ang => angles[ang].near.filter(x => x.id === id)
    .map(x => ({ label: `${cap(x.type)} ${ANGLE_CARD[ang].label}`, small: `${x.orb.toFixed(1)}°`, icons: [x.type as IconName, ANGLE_CARD[ang].icon], card: ANGLE_CARD[ang].card })))
  const angleChips = (ang: 'ASC' | 'MC'): VChip[] => [...angles[ang].on, ...angles[ang].near]
    .map((x: AngleAspect) => ({ label: `${cap(x.type)} ${BODY_NAME[x.id]}`, small: `${x.orb.toFixed(1)}°`, icons: [x.type as IconName, BODY_ICON[x.id]], card: bodySlug(x.id) }))
  const angleParts = (ang: 'ASC' | 'MC'): VPart[] => {
    const { near } = angles[ang]
    if (!near.length) return []
    // Someone else's chart gets the plain name of the aspect: "what Elvis is known for" over a general text read as a fact about him.
    const headOf = (x: AngleAspect) => (opts.you ? `${BODY_NAME[x.id]} and ${ang === 'ASC' ? 'how you come across' : 'what you’re known for'}` : `${BODY_NAME[x.id]} ${x.type} the ${ANGLE_CARD[ang].label}`)
    return [
      ...near.map(x => ({ head: headOf(x), icon: BODY_ICON[x.id], text: angleText(x.id, x.type, ang), ...whole(`${x.id}_${x.type}_${ang}`) })),
      { head: 'About the birth time', text: `${near.length > 1 ? 'These last readings depend' : 'This last reading depends'} on an exact birth time. If the time is off by 15 minutes or so, a different one may fit.` },
    ]
  }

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
  // Same rule for the no-dignity note and the aspect explainers (12/20 stranger read: 6 identical
  // dignity notes and 18 explainers per chart). Cards open in any order, so later ones keep a short form.
  const saidBefore = new Set<Dignity>()
  let peregrineSaid = false
  const aspectSaid = new Set<string>()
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
    chips.push(...aspectChips(id), ...planetAngleChips(id))

    const parts: VPart[] = []
    let onAngleSameHouse = false
    if (CT.body[id] || P?.description) parts.push({ head: `What ${theName(id)} is`, icon: BODY_ICON[id], text: CT.body[id] ?? lead(P?.description ?? ''), more: { href: `/astrology-planets/${id.toLowerCase()}`, label: `All about ${theName(id)}` } })
    // On an angle (within 5° of the Midheaven or Ascendant), where a text exists. Other people's charts show both
    // (owner 12/28; Midheaven added with set ang2) and keep the house text below it.
    // (owner 12/9): the most personal fact about an outer planet, so it leads the readings. When the
    // planet counts in the house before the angle, say so, since that house text reads differently.
    if (hasTime) for (const [ang, lon, label, angHouse] of [['MC', chart.midheaven, 'Midheaven', 10], ['ASC', chart.ascendant, 'Ascendant', 1]] as const) {
      // A hand-written card text first, else the plain reading entry for that conjunction (12/9 Step 5).
      const conj = youEntry(`${id}|conjunction|${ang}`)
      const text = opts.you ? YOU_ON_ANGLE[`${id}_${ang}`] ?? (conj?.plain ? conj.text : undefined)
        : aspectTx.pairText('conjunction', id, ang)
      if (!text || lon == null) continue
      let d = Math.abs(b.lon - lon); if (d > 180) d = 360 - d
      if (d > 5) continue
      // Only when the angle is that house's cusp (Placidus; not the Whole Sign fallback above ~66°).
      const isCusp = cusps ? Math.abs(((cusps[angHouse] - lon + 540) % 360) - 180) < 0.5 : false
      const before = isCusp && b.house && b.house !== angHouse
        ? `\n\nBy house, it counts in ${opts.you ? 'your' : 'the'} ${ordinal(b.house)}, just short of where the ${ordinal(angHouse)} begins, but this close to the ${label} most astrologers read it as on it.`
        : ''
      parts.push({ head: `${BODY_NAME[id]} on the ${label}`, icon: BODY_ICON[id], text: text + before })
      if (opts.you && b.house === angHouse) onAngleSameHouse = true // review 3 (Kelly): the house text would say it again
    }
    // The Moon moves about half a degree an hour: within 1° of a sign edge, a birth time off by an hour
    // or two changes the sign. Say so plainly (review 3, Kelly's Moon at 0° Leo).
    if (id === 'MOON' && hasTime && !b.alt && !b.noDeg && (b.deg < 1 || b.deg > 29)) {
      const i = SIGN_NAMES.indexOf(b.sign as never), early = b.deg < 1
      const other = SIGN_NAMES[(i + (early ? 11 : 1)) % 12]
      const hrs = Math.max(1, Math.round((early ? b.deg : 30 - b.deg) / 0.5))
      const span = hrs === 1 ? 'about an hour' : `about ${hrs} hours`
      const otherMoon = `${/^[AEIOU]/.test(other) ? 'an' : 'a'} ${other} Moon`
      parts.push({ head: 'Near the edge of the sign', icon: BODY_ICON[id], text: opts.you
        ? (early ? `Going by the birth time you have, your Moon had been in ${b.sign} for only ${span}` : `Going by the birth time you have, your Moon was ${span} away from moving into ${other}`) +
          `. Birth times aren't always exact. If you were really born that much ${early ? 'earlier' : 'later'}, you have ${otherMoon} instead. Read that one too and see which sounds more like you.`
        : (early ? `The Moon had only been in ${b.sign} for ${span}` : `The Moon was ${span} from moving into ${other}`) +
          ` at the recorded birth time. Birth times aren't always exact. If the real one was that much ${early ? 'earlier' : 'later'}, this is ${otherMoon} instead, so it's worth reading the ${other} one too.` })
    }
    const couldBe = !b.alt ? [b.sign] : b.alt.when === 'earlier' ? [b.alt.sign, b.sign] : [b.sign, b.alt.sign]
    for (const s of couldBe) {
      const inSign = getPlanetInSign(id, s)
      if (inSign) parts.push({ head: `${BODY_NAME[id]} in ${s}`, sign: s, text: inSign, ...whole(`${id}_${s}`), more: { href: `/interpretations/${slugP}-in-${s.toLowerCase()}`, label: `${BODY_NAME[id]} in ${s} in other charts` } })
    }
    let dignity: VCard['dignity']
    if (b.dignity) {
      const homes = SIGN_NAMES.filter(s => RULER[s] === id)
      const opp = (s: string) => SIGN_NAMES[(SIGN_NAMES.indexOf(s as never) + 6) % 12]
      const ex = EXALT[id]
      const say: Record<Dignity, string> = {
        rulership: `${b.sign} is ${homes.length > 1 ? 'one of the signs' : 'the sign'} ${the(id)} rules${saidBefore.has('rulership') ? ", so it's at home here too." : '. Astrologers call this being at home: it can put its feet up and be itself. No sign suits it better.'}`,
        exaltation: saidBefore.has('exaltation') ? `${cap(the(id))} is exalted in ${b.sign}, so it does very well here too.` : `Astrologers say ${the(id)} is exalted in ${b.sign}. It doesn't rule this sign, but it's treated like the guest of honor here, and it does very well.`,
        detriment: `${b.sign} is the sign opposite ${list(homes.filter(h => opp(h) === b.sign))}, where ${the(id)} is at home. Astrologers call this detriment. What comes easily to it there takes more thought here.`,
        fall: `${b.sign} is the sign opposite ${ex}, where ${the(id)} does so well. Astrologers call this its fall. It can take longer to feel comfortable here.`,
        peregrine: `Some signs help a planet, and some get in its way. ${b.sign} does neither for ${the(id)}, so astrologers say it has no major dignity here.`,
      }
      // Lilly's triplicity: a smaller dignity that depends on day or night (Mars holds water either way).
      const el = ELEMENT_OF[b.sign], [byDay, byNight] = TRIPLICITY[el]
      const both = byDay === id && byNight === id
      let trip = ''
      if (both) trip = ` It also gets a small boost from being in ${el === 'Air' || el === 'Earth' ? 'an' : 'a'} ${el.toLowerCase()} sign. Astrologers call that triplicity.`
      else if (day !== null && (day ? byDay : byNight) === id) trip = ` It also gets a small boost, because ${the(id)} does well in ${el.toLowerCase()} signs in a ${day ? 'day' : 'night'} chart. Astrologers call that triplicity.`
      else if (day === null && (byDay === id || byNight === id)) trip = ` In a ${byDay === id ? 'day' : 'night'} chart it would also get a small boost from being in ${el === 'Air' || el === 'Earth' ? 'an' : 'a'} ${el.toLowerCase()} sign, which astrologers call triplicity. It takes a birth time to know.`
      // Mercury's double standings (Virgo, Pisces): one more sentence, and both cells lit.
      const also = b.dignity2 === 'exaltation'
        ? ` It's also exalted here, so astrologers see this as its best sign of all.`
        : b.dignity2 === 'fall'
        ? ` It's also called ${the(id)}’s fall, because ${the(id)} is exalted in ${ex} too.`
        : ''
      const is = (d: Dignity) => b.dignity === d || b.dignity2 === d
      // Best and weakest signs get their meaning sentence (sets G and W); the generic rank line is the fallback.
      const meaning = b.dignity !== 'peregrine' ? lines.get(strongKey(b)) : null
      const short = b.dignity === 'peregrine' && peregrineSaid
      if (b.dignity === 'peregrine') peregrineSaid = true
      saidBefore.add(b.dignity) // the term is explained once per chart, like peregrine
      const body = short ? `${b.sign} doesn't make things easier or harder for ${the(id)}.${trip}` : `${say[b.dignity]}${also}${trip} ${meaning ?? CT.dignityMeaning[b.dignity]}`
      parts.push({ head: `${dignityTag(b, DIGNITY_LABEL)} in ${b.sign}`, text: body, dig: true })
      dignity = { cells: [
        { label: 'At home', value: list(homes), on: is('rulership') },
        { label: 'Exalted', value: ex, on: is('exaltation') },
        { label: 'Detriment', value: list(homes.map(opp)), on: is('detriment') },
        { label: 'Fall', value: opp(ex), on: is('fall') },
      ] }
    } else if (!b.alt && ['URANUS', 'NEPTUNE', 'PLUTO'].includes(id)) {
      parts.push({ head: `Dignity in ${b.sign}`, text: outerDignitySaid ? CT.outerShort.replace('{name}', BODY_NAME[id]) : CT.outer })
      outerDignitySaid = true
    }
    // (Day/night chart: its own card from the 'Born' tile; no longer repeated in the Sun card, 12/8.)
    // Where the Sun was in the sky at birth: the time of day lives in code, not in house texts (owner 12/15).
    if (id === 'SUN' && hasTime) {
      const sky = sunSkyLine(b.lon, chart.midheaven, opts.lat)
      if (sky) parts.push({ head: opts.you ? 'The sky when you were born' : `The sky when ${name} was born`, icon: 'sun', text: sky })
    }
    if (b.house && !onAngleSameHouse) {
      const combo = getCombo(id, b.sign, b.house)
      const inHouse = combo || getPlanetInHouse(id, b.house)
      if (inHouse) parts.push({ head: `${BODY_NAME[id]} in the ${ordinal(b.house)} house`, icon: BODY_ICON[id], text: inHouse, ...whole(combo ? `${id}_${b.sign}_H${b.house}` : `${id}_H${b.house}`), more: { href: `/interpretations/${slugP}-in-house-${b.house}`, label: `${BODY_NAME[id]} in the ${ordinal(b.house)} house in other charts` } })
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
      chips: [...(byId[r] ? [{ small: 'Chart ruler', label: `${BODY_NAME[r]} ${ordinal(byId[r].house!)}`, icons: [BODY_ICON[r]], card: bodySlug(r) }] : []), ...angleChips('ASC')],
      parts: [
        { head: 'What the rising sign is', icon: 'ascendant', text: lead(ANGLE_GENERAL.ASC), more: { href: '/rising-signs', label: 'All twelve rising signs' } },
        ...(angleIn('ASC', risingSign) ? [{ head: `${risingSign} rising`, sign: risingSign, text: (opts.you && YOU_RISING[risingSign]) || angleIn('ASC', risingSign), ...whole(`ASC_${risingSign}`), more: { href: `/rising-signs/${risingSign.toLowerCase()}`, label: `All about ${risingSign} rising` } }] : []),
        // Owner's own chart: how the Sun sign and the rising sign read together (reading page entry).
        ...(byId.SUN && !byId.SUN.alt && youEntry(`SUN_ASC:${byId.SUN.sign}|${risingSign}`) ? entryParts(youEntry(`SUN_ASC:${byId.SUN.sign}|${risingSign}`)!, `${byId.SUN.sign} Sun with ${risingSign} rising`, 'sun') : []),
        ...angleParts('ASC'),
      ],
      people: risingPeople.length ? { title: `Also ${risingSign} rising`, list: risingPeople } : undefined,
    }
    const mcSign = chart.midheavenSign
    cards.midheaven = {
      key: 'midheaven', title: `Midheaven in ${mcSign}`, line: 'The top of the chart: career and public life',
      disc: { color: DISC.RISING, icon: 'midheaven' }, chips: angleChips('MC'),
      parts: [
        { head: 'What the Midheaven is', icon: 'midheaven', text: lead(ANGLE_GENERAL.MC), more: { href: '/learn/angles', label: 'The four angles of a chart' } }, // review #13, 12/10
        ...(angleIn('MC', mcSign) ? [{ head: `Midheaven in ${mcSign}`, sign: mcSign, text: (opts.you && YOU_MC[mcSign]) || angleIn('MC', mcSign), ...whole(`MC_${mcSign}`) }] : []),
        ...angleParts('MC'),
      ],
    }
    cards['chart-ruler'] = {
      key: 'chart-ruler', title: 'Chart ruler', disc: { color: DISC.RISING, icon: BODY_ICON[r] }, chips: byId[r] ? [{ label: BODY_NAME[r], icons: [BODY_ICON[r]], card: bodySlug(r) }] : [],
      // Facts, then the house link from the 1st (set E).
      parts: [{ head: 'What it is', text: CT.term.chartRuler }, ...(byId[r] ? [{ head: `In ${N} chart`, text:
        `${risingSign} rises, so ${the(r)} rules the chart. ${NS} ${BODY_NAME[r]} is in ${byId[r].sign}, in the ${ordinal(byId[r].house!)} house, the house of ${topics(byId[r].house!)}.` +
        say(`line.ruler.1.${byId[r].house}`) + // its sign's note is in What stands out: not again here (repeat check 12/15)
        (tr && byId[tr] ? ` Modern astrologers give ${risingSign} to ${BODY_NAME[tr]}, and ${N} ${BODY_NAME[tr]} is in ${byId[tr].sign} in the ${ordinal(byId[tr].house!)} house.` : '') }] : [])],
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
            // No degrees in prose (owner 12/15). Facts only: how it is worked out belongs in the explainer
            // above (plan 12/15, item I), not in every chart.
            text: `${NS} Part of Fortune falls in ${pSign}` + (pHouse ? `, in the ${ordinal(pHouse)} house, the house of ${topics(pHouse)}.` : '.') +
              ` ${cap(the(lord))} rules ${pSign}, so it can say more about this` +
              (L && L.house ? `. ${NS} ${BODY_NAME[lord]} is in ${L.sign}, in the ${ordinal(L.house)} house.` : '.'),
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
    // Name what the house is about, not just its number (plan 12/15, item B).
    if (starts.length === 1) facts.push(`${s} starts ${N} ${ordinal(starts[0])} house, the house of ${topics(starts[0])}.`)
    else if (starts.length) facts.push(`${s} starts ${N} ${list(starts.map(ordinal))} houses: ${starts.map(h => topics(h)).join('; ')}.`)
    cards[s.toLowerCase()] = {
      key: s.toLowerCase(), title: s, line: `${el}, ${MODE_OF[s].toLowerCase()}, ruled by ${the(RULER[s])}` + (modernRuler(s) ? ` (modern: ${BODY_NAME[modernRuler(s)!]})` : ''),
      disc: { color: GROUP_COLOR[el], icon: signIcon(s) },
      chips: inSign.map(b => ({ label: BODY_NAME[b.id], icons: [BODY_ICON[b.id]], card: bodySlug(b.id) })),
      parts: [
        ...(info ? [{ head: `What ${s} is`, sign: s, text: CT.sign[s] ?? lead(info.description), more: { href: `/zodiac-signs/${s.toLowerCase()}`, label: `All about ${s}` } }] : []),
        ...(facts.length ? [{ head: `In ${N} chart`, text: facts.join(' ') }] : []),
      ],
    }
  }

  // ---- house cards ----
  if (cusps) for (let h = 1; h <= 12; h++) {
    const s = signOfLon(cusps[h]), H = hubTx.house(h), inside = ten.filter(b => b.house === h).concat(bodies.filter(b => !TEN.includes(b.id) && b.house === h))
    const r = RULER[s], rb = byId[r], tr = modernRuler(s)
    // No degrees in prose (owner 12/15): the wheel and table carry them.
    let mine = `${NS} ${ordinal(h)} house begins in ${s}, so ${the(r)} rules it.`
    // Facts here; what the link means is a written sentence (set E, line.ruler.<this house>.<ruler's house>).
    // A ruler in this house's own sign but counted in another house says why in the same sentence, once.
    const rulerHere = !!rb && rb.sign === s && rb.house !== h
    if (rb) mine += (rb.house === h
      ? ` ${NS} ${BODY_NAME[r]} is in this house itself, in ${rb.sign}.`
      : rulerHere
      ? ` ${NS} ${BODY_NAME[r]} is in ${s} too, but ${signOfLon(cusps[rb.house!]) === s ? `past the point where the ${ordinal(rb.house!)} house starts` : 'earlier in the sign than where this house starts'}, so it counts in the ${ordinal(rb.house!)} house, the house of ${topics(rb.house!)}.`
      : ` ${NS} ${BODY_NAME[r]} is in ${rb.sign}, in the ${ordinal(rb.house!)} house, the house of ${topics(rb.house!)}.`) + (h === 1 ? '' : say(`line.ruler.${h}.${rb.house}`)) // the 1st's link is on the chart ruler card: once a page
    if (tr && byId[tr]) mine += ` Its modern ruler, ${BODY_NAME[tr]}, is in ${byId[tr].sign} in the ${ordinal(byId[tr].house!)} house.`
    // The ruler, when inside, was named just above: list the others as "here too".
    const others = rb && rb.house === h ? inside.filter(b => b.id !== r) : inside
    if (others.length) mine += ` ${cap(list(others.map(b => the(b.id))))} ${others.length === 1 ? 'is' : 'are'} ${others.length < inside.length ? 'here too' : 'in this house'}.`
    const icp = interceptedIn(cusps, h)
    if (opts.houseSystem === 'W' && houseOfLon(chart.midheaven, cusps) === h) mine += ` In Whole Sign houses the Midheaven is a point, not the start of the 10th, so it can fall in the 9th, 10th, or 11th; in ${N} chart it falls in this house.`
    if (icp.length) mine += ` ${list(icp)} ${icp.length > 1 ? 'fit' : 'fits'} entirely inside this house without starting any house of ${icp.length > 1 ? 'their' : 'its'} own. Astrologers call ${icp.length > 1 ? 'these signs' : 'that sign'} intercepted; it happens with uneven houses, more often far from the equator.`
    // A house is named for the sign on its cusp, so readers look there for every planet in that
    // sign. Say where the sign's other planets fall (owner 12/8: Mars in Capricorn, 10th, while
    // the 11th begins later in Capricorn).
    const elsewhere = bodies.filter(b => !b.alt && b.sign === s && b.house && b.house !== h && !(rulerHere && b.id === r))
    if (elsewhere.length) {
      const byHouse = [...new Set(elsewhere.map(b => b.house!))]
      // Review 12/9: say where the cusp falls relative to the planet, in reading order.
      // "Jupiter is in Pisces too, at 12°, before the 1st house starts at 20°, so it counts in the 12th."
      const one = elsewhere.length === 1
      const who = one
        ? `${cap(the(elsewhere[0].id))} is in ${s} too`
        : `${cap(list(elsewhere.map(b => the(b.id))))} are in ${s} too`
      if (byHouse.length === 1) {
        const hh = byHouse[0]
        // The planet's house starts in this same sign: the planet is past that cusp. Otherwise it sits before this house's cusp.
        const where = signOfLon(cusps[hh]) === s
          ? `past the point where the ${ordinal(hh)} house starts`
          : `earlier in the sign than where the ${ordinal(h)} house starts`
        mine += ` ${who}, ${where}, so ${one ? 'it counts' : 'they count'} in the ${ordinal(hh)}.`
      } else {
        mine += ` ${who}, in other houses (${list(elsewhere.map(b => `${BODY_NAME[b.id]} in the ${ordinal(b.house!)}`))}).`
      }
    }
    // The readings for what is inside, so the house card reads on its own (owner 12/8): for each
    // planet, the planet in this house, then the planet in its sign. The full reading, not an opening
    // (owner 12/15: "full reading... say what needs to be said about the placement"). It repeats the
    // planet card's text, so watch the page data size (Next warns past 128 kB).
    const insideParts: VPart[] = inside.filter(b => !b.alt).flatMap(b => {
      const ps: VPart[] = []
      const inHouse = getPlanetInHouse(b.id, h), inSign = getPlanetInSign(b.id, b.sign)
      if (inHouse) ps.push({ head: `${BODY_NAME[b.id]} in the ${ordinal(h)} house`, icon: BODY_ICON[b.id], text: inHouse })
      if (inSign) ps.push({ head: `${BODY_NAME[b.id]} in ${b.sign}`, sign: b.sign, text: inSign })
      return ps
    })
    cards[`house-${h}`] = {
      key: `house-${h}`, title: `The ${ordinal(h)} house`, line: HOUSE_KEYS[h], disc: houseDisc(h, s),
      chips: [{ label: s, icons: [signIcon(s)], card: s.toLowerCase() }, ...inside.map(b => ({ label: BODY_NAME[b.id], icons: [BODY_ICON[b.id]], card: bodySlug(b.id) }))],
      parts: [
        ...(H ? [{ head: `What the ${ordinal(h)} house is`, text: CT.house[h] ?? lead(H.description), more: { href: `/astrology-houses/${h}`, label: `All about the ${ordinal(h)} house` } }] : []),
        { head: `In ${N} chart`, text: mine },
        ...(youEntry(`HOUSE:${h}|${s}`) ? entryParts(youEntry(`HOUSE:${h}|${s}`)!, `${s} on the ${ordinal(h)}`, undefined, s) : []),
        ...insideParts,
        ...(!inside.length && H?.emptyHouse ? [{ head: 'An empty house', text: (opts.you && H.emptyHouseYou) || H.emptyHouse }] : []),
      ],
    }
  }

  // ---- aspect cards ----
  for (const x of aspects) {
    const A = ASPECTS[x.type], an = BODY_NAME[x.a], bn = BODY_NAME[x.b]
    const libPair = aspectTx.pairText(x.type, x.a, x.b)  // aspect texts from the database (family 3, 12/9)
    const pairText = libPair ? libPair
      : `${cap(the(x.a))} carries ${ROLE[x.a]}; ${the(x.b)} carries ${ROLE[x.b]}. In ${N} chart ${art(x.type)} joins them. ${NATURE_LINE[A.nature]}`
    const seen = aspectSaid.has(x.type); aspectSaid.add(x.type)
    cards[x.key] = {
      key: x.key, title: `${an} ${x.type} ${bn}`, line: x.loose ? `${NATURE_SAY[A.nature]}, close all day` : `${NATURE_SAY[A.nature]}, ${x.orb.toFixed(1)}° from exact`,
      disc: { color: DISC.RISING, icon: x.type as IconName },
      chips: [{ label: an, icons: [BODY_ICON[x.a]], card: bodySlug(x.a) }, { label: bn, icons: [BODY_ICON[x.b]], card: bodySlug(x.b) }],
      parts: [
        { head: `What ${art(x.type)} is`, icon: x.type as IconName, text: lead(aspectTx.byType[x.type].description, seen ? 1 : 70), more: { href: `/astrology-aspects/${x.type}`, label: `All about the ${x.type}` } },
        ...(youEntry(`${x.a}|${x.type}|${x.b}`)
          ? entryParts(youEntry(`${x.a}|${x.type}|${x.b}`)!, `${an} and ${bn}`, BODY_ICON[x.a]).map(p => ({ ...p, ...whole(`${x.a}_${x.type}_${x.b}`) }))
          : [{ head: `${an} and ${bn}`, icon: BODY_ICON[x.a], text: pairText, ...whole(`${x.a}_${x.type}_${x.b}`) }]),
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
    // Facts, then the share's meaning sentence (set F: line.share.<member>.<lead|middle|one|missing|tilt>).
    // A share that depends on an unknown birth time gets no sentence (it may not be true).
    // The meaning sentence goes last, after every fact (including "Also here").
    let t: string, mean = ''
    const share = (kind: string) => { mean = say(`line.share.${m.toLowerCase()}.${kind}`); return '' }
    if (!n && max) t = `None of ${N} ten planets were in ${m.toLowerCase()} signs all day.${maybeText}`
    else if (!n) t = `None of ${N} ten planets are in ${m.toLowerCase()} signs.` + share('missing')
    else {
      // "the Sun in Aries, and Saturn and Uranus in Sagittarius": a comma when a group has its own "and".
      const joined = bySign.length === 2 && bySign.some(x => x.includes(' and ')) ? bySign.join(', and ') : list(bySign)
      t = `${WORD[n]} of ${N} ten planets ${n === 1 ? 'is' : 'are'} in ${m.toLowerCase()} signs: ${joined}.${maybeText}`
      if (max > n && st !== 'dominant') t += ''
      else if (g.name === 'Polarity') t += st === 'dominant' ? ` So ${N} chart tilts ${m.toLowerCase()}.` + share('tilt') : n * 2 === ten.length ? ' The two sides are even.' : ` The other side carries more of ${N} chart.` + share('minor')
      else if (st === 'dominant') t += ` That makes ${m.toLowerCase()} the strongest ${g.noun} in ${N} chart.` + share('lead')
      else if (n === 1) t += share('one')
      else t += share('middle')
    }
    const also: string[] = []
    if (risingSign && g.of(risingSign) === m) also.push(`the rising sign, ${risingSign}`)
    bodies.filter(b => !TEN.includes(b.id) && g.of(b.sign) === m).forEach(b => also.push(`${theName(b.id)} in ${b.sign}`))
    // "the rising sign, Pisces, and Chiron in Gemini": a comma before "and" when an item has its own comma.
    if (also.length) t += ` Also here: ${also.length === 2 && also.some(x => x.includes(',')) ? also.join(', and ') : list(also)}.`
    t += mean
    cards[m.toLowerCase()] = {
      key: m.toLowerCase(), title: m, line: max > n ? `${WORD[n]} ${max === n + 1 ? 'or' : 'to'} ${WORD[max].toLowerCase()} of 10 planets` : `${WORD[n]} of 10 planets`, disc: { color: GROUP_COLOR[m], mark: m }, switcher: g.name,
      chips: [...(st ? [{ label: st === 'lacking' ? 'Lacking' : 'Dominant', tone: st } as VChip] : []), ...ps.map(b => ({ label: BODY_NAME[b.id], small: b.sign, icons: [BODY_ICON[b.id]], card: bodySlug(b.id) }))],
      ring: m,
      parts: [
        { head: `What ${m.toLowerCase()} is`, text: CT.group[m][0] },
        { head: `The ${m.toLowerCase()} signs`, text: CT.group[m][1], ...(ELEMENT_ARTICLE[m] ? { more: { href: `/blog/${ELEMENT_ARTICLE[m]}`, label: `More about the ${m.toLowerCase()} signs` } } : {}) },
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
    let mean = CT.numMeaning[value] ?? ''
    if (key === 'personal-year' && CT.yearTheme[value]) mean = `${opts.you ? 'For you' : `For ${name}`}, numerologists read ${thisYear} as ${CT.yearTheme[value]}. ${mean}` // a reading, not a forecast
    if (root) mean += ` ${value === 11 ? 'An' : 'A'} ${value} year is also a ${root} year underneath: ${CT.yearTheme[root]}.${value === 33 ? ' A 33 year is rare: it needs every part of the sum to be a master number.' : ''}`
    cards[key] = {
      key, title: `${label} ${shown}`, line: from, disc: { color: DISC.RISING, text: String(value) }, switcher: 'numbers', chips: [],
      parts: [
        { head: `What the ${label.toLowerCase()} number is`, text: CT.numWhat[key] },
        { head: 'How it is worked out', text: how },
        { head: `The number ${value}`, text: mean },
      ],
    }
  }
  if (Y && M && D) {
    const rm = reduce(M), rd = reduce(D), ry = reduce(digits(Y)), lp = reduce(rm + rd + ry)
    addNum('life-path', 'Life Path', lp, 'From the birth date',
      `Take each part of the birth date and add its digits until one digit is left (11, 22, and 33 stay as they are). The month ${M} gives ${rm}, the day ${D} gives ${rd}, and the year ${Y} adds up to ${digits(Y)}, which gives ${ry}. Together, ${rm} + ${rd} + ${ry} = ${rm + rd + ry}${rm + rd + ry !== lp ? `, which reduces to ${lp}` : ''}.`)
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
  if (M && D && !opts.died) {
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
      parts: [{ head: 'What it is', text: day ? CT.term.day : CT.term.night, more: { href: '/glossary#day-and-night-charts', label: 'Day and night charts in the glossary' } }, { head: `In ${N} chart`, text: `At ${when} in ${opts.birthCity}, the Sun was ${day ? 'above' : 'below'} the horizon, in the ${ordinal(sun.house)} house.` }],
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
      // Owner 12/15 (decision 5): what the phase is, plus one plain line of our own (set P). The old
      // "said to" line stays only until that set is written.
      parts: [{ head: 'What it is', text: CT.term.phase, more: { href: '/glossary#moon-phase', label: 'Moon phase in the glossary' } }, { head: `In ${N} chart`, text:
        (hasTime ? (el <= 180 ? 'The Moon was pulling away from the Sun, growing toward full.' : 'The Moon was past full, shrinking toward the next New Moon.') : 'The Moon was in this phase all day.') +
        (say(`line.phase.${slugOf(ph[1])}`) || ' ' + CT.phase[ph[1]]) }],
    }
  }
  const stel = SIGN_NAMES.map(s => ({ s, ps: settled.filter(b => b.sign === s) })).filter(x => x.ps.length >= 3)
  if (stel.length) {
    tiles.push({ label: 'Stellium', value: stel.map(x => `${WORD[x.ps.length]} in ${x.s}`).join(', '), card: 'stellium' })
    cards.stellium = {
      key: 'stellium', title: 'Stellium', disc: { color: GROUP_COLOR[ELEMENT_OF[stel[0].s]], icon: signIcon(stel[0].s) },
      chips: stel.flatMap(x => x.ps.map(b => ({ label: BODY_NAME[b.id], small: x.s, icons: [BODY_ICON[b.id]], card: bodySlug(b.id) }))),
      parts: [
        { head: 'What it is', text: CT.term.stellium },
        // 12/8: say where the cluster sits and what its sign brings, not only who is in it.
        { head: `In ${N} chart`, text: stel.map(x => {
          const hs = [...new Set(x.ps.map(b => b.house).filter(Boolean))] as number[]
          const where = !hs.length ? '' : hs.length === 1 ? ` All of them sit in the ${ordinal(hs[0])} house (${HOUSE_KEYS[hs[0]]}), so that part of life gets a lot of attention too.` : ` They spread over the ${list(hs.sort((p, q) => p - q).map(ordinal))} houses.`
          return `${WORD[x.ps.length]} planets in ${x.s}: ${list(x.ps.map(b => the(b.id)))}.${where}`
        }).join(' ') },
        // Review 3 (owner 12/9, STYLE 10): the "all together" reading lives here, so each planet's own
        // text can keep to its own job. Plain, built from the cluster, the rising sign and the opposite sign.
        ...stel.map(x => {
          const you = !!opts.you, them = you ? 'you' : 'them'
          const jobs = x.ps.map(b => CT.stelliumJob[b.id]?.[you ? 'you' : 'they']).filter(Boolean) as string[]
          const opp = SIGN_NAMES[(SIGN_NAMES.indexOf(x.s as never) + 6) % 12]
          const rise = risingSign && risingSign !== x.s ? ` People tend to meet ${N} ${risingSign} rising first, and find the ${x.s} side as they get to know ${them}.` : ''
          // Not when the opposite sign is their rising sign: that is the side people meet first, so "more practice" is wrong (12/29).
          const practice = risingSign === opp ? '' : ` What may take more practice is the opposite sign, ${opp}: ${CT.stelliumOpp[opp]}.`
          return { head: `${x.s}, ${WORD[x.ps.length].toLowerCase()} times over`, sign: x.s,
            text: `${CT.stelliumSign[x.s]}${jobs.length ? ` In ${N} chart it touches ${list(jobs)}.` : ''}${rise}${practice}`,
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
        { head: 'In your chart', text: `The triangle: ${list(kite.corners.map(id => `${the(id)} in ${byId[id].sign}`))}${els.length === 1 ? `, all ${els[0].toLowerCase()} signs` : ''}.\n\nThe tip: ${the(kite.tip)} in ${tip.sign}${tip.house ? `, in the ${ordinal(tip.house)} house, the house of ${topics(tip.house)}` : ''}. It sits opposite ${the(o)} and links to ${the(s1)} and ${the(s2)}.${say(`line.kite.${bodySlug(kite.tip)}`)}` },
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
    // Set R: one sentence by kind. Personal = Mercury, Venus or Mars among them; outer = only Jupiter to Pluto.
    parts: [{ head: 'What it is', text: CT.term.retro, more: { href: '/glossary#retrograde', label: 'Retrograde in the glossary' } }, { head: `In ${N} chart`, text: (retro.length ? `${cap(list(retro.map(b => the(b.id))))} ${retro.length === 1 ? 'was' : 'were'} retrograde at birth.` : `None of ${N} ten planets were retrograde at birth, so every one of them was moving forward.`) +
      say(`line.retro.${!retro.length ? 'none' : retro.some(b => ['MERCURY', 'VENUS', 'MARS'].includes(b.id)) ? 'personal' : 'outer'}`) }],
  }

  // ---- birth time tier ----
  let tier: VTier | null = null
  if (!hasTime) {
    tier = { tier: 'No time', rodden: null, meaning: null, url: null }
    cards['birth-time'] = {
      key: 'birth-time', title: 'No reliable birth time', disc: { color: DISC.RISING, text: '?' }, chips: [],
      parts: [{ head: 'What that changes', text: CT.term.noTime }],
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


  // ---- what stands out (owner 12/15, plan decision 1): at most 6, at most one of each kind, most
  // visible first: a planet on an angle; the chart ruler and its condition; a shape (Kite or stellium,
  // with a strong tip planet folded in); one strength summary; the element lead or lack; one tension
  // (a planet in its weakest sign, else the tightest hard aspect); then the tightest aspect if there's room.
  // Notes are the written sentences where they exist (sets G, W, H), else a plain fact.
  const standsOut: NonNullable<CelebView['standsOut']> = []
  const best = (b: VBody) => b.dignity === 'rulership' || b.dignity === 'exaltation'
  const rank = (b: VBody) => (b.dignity2 === 'exaltation' ? 'at home and exalted' : b.dignity === 'exaltation' ? 'exalted' : 'at home')
  const houseTag = (b: VBody) => (b.house ? `, ${ordinal(b.house)} house` : '')
  // 1. On an angle: the closest of the ten to the rising point or the Midheaven, within 5 degrees.
  if (hasTime && cusps) {
    let on: { b: VBody; ang: 'ASC' | 'MC'; d: number } | null = null
    for (const b of ten) for (const [ang, lon] of [['ASC', chart.ascendant], ['MC', chart.midheaven]] as const) {
      let d = Math.abs(b.lon - lon); if (d > 180) d = 360 - d
      if (d <= 5 && (!on || d < on.d)) on = { b, ang, d }
    }
    if (on) standsOut.push({
      card: bodySlug(on.b.id), title: `${BODY_NAME[on.b.id]} on the ${on.ang === 'ASC' ? 'Ascendant' : 'Midheaven'}`,
      note: lines.note(`line.angle.${bodySlug(on.b.id)}.${on.ang.toLowerCase()}`) ?? `Right on the ${on.ang === 'ASC' ? 'rising point, the chart’s most personal spot' : 'top of the chart, its most public point'}`,
      icons: [BODY_ICON[on.b.id]],
    })
  }
  // 2. The chart ruler and its condition (timed charts only).
  const rulerId = risingSign ? RULER[risingSign] : null, rulerB = rulerId ? byId[rulerId] : null
  if (rulerB && cards['chart-ruler']) {
    const cond = rulerB.dignity && rulerB.dignity !== 'peregrine' ? lines.note(strongKey(rulerB)) : null
    standsOut.push({
      card: 'chart-ruler',
      title: `${BODY_NAME[rulerB.id]} rules the chart${best(rulerB) ? `, ${rank(rulerB)} in ${rulerB.sign}` : ` from ${rulerB.sign}`}${houseTag(rulerB)}`,
      // Its sign's note when it is in a best or hardest sign, else its house's note (set E notes), else the fact.
      note: cond ?? lines.note(`line.ruler.1.${rulerB.house}`) ?? `${risingSign} rises, so ${the(rulerB.id)} sets the tone for the whole chart`,
      icons: [BODY_ICON[rulerB.id]],
    })
  }
  // 3. One shape: the Kite first (its tip folded in when strong), else the biggest stellium.
  if (kite && cards.kite) {
    const tip = byId[kite.tip], els = [...new Set(kite.corners.map(id => ELEMENT_OF[byId[id].sign]))]
    const gift = lines.note(`line.kite.gift.${els.length === 1 ? els[0].toLowerCase() : 'mixed'}`), push = lines.note(`line.kite.tip.${bodySlug(kite.tip)}`)
    standsOut.push({
      card: 'kite',
      title: `A Kite, with ${the(kite.tip)} at the tip${best(tip) ? `, ${rank(tip)} in ${tip.sign}` : ''}`,
      // One disc like every other row (owner 12/15): the kite shape in the triangle's element color.
      // Two halves (12/28): the gift comes from the triangle's element, the push from the tip planet. A single line per
      // tip gave every Mars Kite a water gift ("understanding people").
      note: gift && push ? `${gift}, ${push}` : `Three ${els.length === 1 ? `${els[0].toLowerCase()} ` : ''}planets in a triangle, with ${the(kite.tip)} pulling it into action`,
      icons: ['kite'],
    })
  } else if (cards.stellium && stel.length) {
    const x = [...stel].sort((p, q) => q.ps.length - p.ps.length)[0]
    const hs = [...new Set(x.ps.map(b => b.house).filter(Boolean))] as number[]
    standsOut.push({
      card: 'stellium',
      title: `${WORD[x.ps.length]} planets in ${x.s}${hs.length === 1 ? `, ${ordinal(hs[0])} house` : ''}`,
      // The card lists the planets, so the row says what that much of one sign is like (fallback: the list).
      note: lines.note(`line.stellium.${x.s.toLowerCase()}`) ?? `${list(x.ps.map(b => BODY_NAME[b.id]))} together: a lot of energy in one part of life`,
      icons: [signIcon(x.s)],
    })
  }
  // 4. Strength, as one item: several planets in their best signs as a count, or the one planet alone
  // (unless the ruler or the Kite's tip row already named it).
  const ANGULAR = new Set([1, 4, 7, 10])
  const strong = settled.filter(best).sort((p, q) => Number(ANGULAR.has(q.house ?? 0)) - Number(ANGULAR.has(p.house ?? 0)))
  const named = new Set([rulerB && cards['chart-ruler'] ? rulerB.id : '', kite && cards.kite ? kite.tip : ''])
  // Several strong planets get a card of their own that gathers them (owner 12/15: the row used to open
  // only the first planet's card). Facts are code; the explainer and the closing line are written texts.
  if (strong.length >= 2) {
    const byRank = new Map<string, VBody[]>()
    strong.forEach(b => byRank.set(rank(b), [...(byRank.get(rank(b)) ?? []), b]))
    const facts = `${WORD[strong.length]} of ${N} ten planets are in their best signs. ` +
      [...byRank].map(([r, bs]) => `${cap(r)}: ${list(bs.map(b => `${the(b.id)} in ${b.sign}`))}.`).join(' ')
    const what = lines.get('line.explain.best')
    cards.strengths = {
      key: 'strengths', title: `${WORD[strong.length]} planets in their best signs`, disc: { color: DISC.SUN, text: String(strong.length) },
      chips: strong.map(b => ({ label: BODY_NAME[b.id], small: `${rank(b)} in ${b.sign}`, icons: [BODY_ICON[b.id]], card: bodySlug(b.id) })),
      parts: [
        ...(what ? [{ head: 'What it means', text: what }] : []),
        { head: `In ${N} chart`, text: facts + say(`line.best.${strong.length >= 4 ? 'many' : 'few'}`) },
      ],
    }
  }
  if (strong.length >= 2) standsOut.push({
    card: 'strengths',
    title: `${WORD[strong.length]} planets in their best signs`,
    // The card lists them, so the row gives the meaning (fallback: the list).
    note: lines.note(`line.best.${strong.length >= 4 ? 'many' : 'few'}`) ?? cap(list(strong.map(b => `${the(b.id)} ${rank(b)} in ${b.sign}`))),
    icons: strong.slice(0, 3).map(b => BODY_ICON[b.id]),
  })
  else if (strong.length === 1 && !named.has(strong[0].id)) standsOut.push({
    card: bodySlug(strong[0].id),
    title: `${BODY_NAME[strong[0].id]} ${rank(strong[0])} in ${strong[0].sign}${houseTag(strong[0])}`,
    note: lines.note(strongKey(strong[0])) ?? `In ${strong[0].dignity === 'exaltation' ? 'the sign where it is exalted' : 'its own sign'}, one of its best`,
    icons: [BODY_ICON[strong[0].id]],
  })
  // 5. The element lead or lack, as one item (both when the chart has both).
  const elLead = groups[0].members.find(x => x.status === 'dominant'), elLack = groups[0].members.filter(x => x.status === 'lacking')
  if (elLead || elLack.length) {
    const leadN = elLead ? settled.filter(b => ELEMENT_OF[b.sign] === elLead.m).length : 0
    const title = elLead && elLack.length ? `Mostly ${elLead.m.toLowerCase()}, no ${list(elLack.map(x => x.m.toLowerCase()))}` : elLead ? `Mostly ${elLead.m.toLowerCase()}` : `No planets in ${list(elLack.map(x => x.m.toLowerCase()))}`
    const parts = [...(elLead ? [`${WORD[leadN]} of the ten planets are in ${elLead.m.toLowerCase()} signs`] : []), ...(elLack.length ? [`${elLead ? 'none' : 'None'} in ${list(elLack.map(x => x.m.toLowerCase()))}`] : [])]
    // The note: the lack's written line first (rarer, and the title already names the lead), else the lead's.
    const note = (elLack.length ? lines.note(`line.share.${elLack[0].m.toLowerCase()}.missing`) : null) ?? (elLead ? lines.note(`line.share.${elLead.m.toLowerCase()}.lead`) : null) ?? parts.join(', ')
    // A row that names two or more elements gets a card gathering all four (owner 12/15); one element opens its own card.
    const els = groups[0].members, settledAll = els.every(x => x.max === x.n)
    let card = (elLack[0] ?? elLead!).m.toLowerCase()
    if ((elLead ? 1 : 0) + elLack.length >= 2 && settledAll) {
      const byN = new Map<number, string[]>()
      ;[...els].sort((p, q) => q.n - p.n).forEach(x => byN.set(x.n, [...(byN.get(x.n) ?? []), x.m]))
      const facts = [...byN].map(([n, ms]) => elLead && ms.length === 1 && ms[0] === elLead.m
        ? `${elLead.m} leads with ${WORD[n].toLowerCase()} of ${N} ten planets.`
        : `${cap(list(ms.map(m => m.toLowerCase())))} ${n === 0 ? (ms.length === 1 ? 'has none' : 'have none') : ms.length === 1 ? `has ${WORD[n].toLowerCase()}` : `have ${WORD[n].toLowerCase()} each`}.`).join(' ')
      const what = lines.get('line.explain.balance')
      cards.balance = {
        key: 'balance', title, disc: { color: GROUP_COLOR[(elLead ?? elLack[0]).m], mark: (elLead ?? elLack[0]).m },
        chips: els.map(x => ({ label: x.m, small: `${x.n} of 10`, card: x.m.toLowerCase(), ...(x.status ? { tone: x.status as 'dominant' | 'lacking' } : {}) })),
        parts: [...(what ? [{ head: 'What it means', text: what }] : []), { head: `In ${N} chart`, text: facts }],
      }
      card = 'balance'
    }
    standsOut.push({ card, title, note, icons: [`${(elLead ?? elLack[0]).m.toLowerCase()}-mark` as IconName] })
  }
  // 6. One tension: a planet in its weakest sign (named kindly, owner decision 4), else the tightest hard aspect.
  const usable = [...aspects].filter(x => !(SLOW3.has(x.a) && SLOW3.has(x.b)) && (!x.loose || !hasTime)).sort((p, q) => p.orb - q.orb)
  const weak = settled.find(b => TEN.includes(b.id) && (b.dignity === 'detriment' || b.dignity === 'fall'))
  let tense: VAspect | undefined
  // The pair's own line, "line.aspect.sun.trine.uranus" (12/28). a and b are always in planet order, so one key per pair.
  const pairNote = (x: VAspect) => lines.note(`line.aspect.${bodySlug(x.a)}.${x.type}.${bodySlug(x.b)}`)
  if (weak) standsOut.push({
    card: bodySlug(weak.id),
    title: `${BODY_NAME[weak.id]} in ${weak.sign}${houseTag(weak)}`,
    note: lines.note(strongKey(weak)) ?? `A sign where it takes more thought, so it finds its own way`,
    icons: [BODY_ICON[weak.id]],
  })
  else if ((tense = usable.find(x => (x.type === 'square' || x.type === 'opposition') && x.orb < 3))) standsOut.push({
    card: tense.key, title: `${BODY_NAME[tense.a]} ${tense.type} ${BODY_NAME[tense.b]}`,
    note: pairNote(tense) ?? (tense.loose ? 'Two sides that want different things, all day long' : 'Two sides that want different things, and neither one is quiet'),
    icons: [BODY_ICON[tense.a], tense.type as IconName, BODY_ICON[tense.b]],
  })
  // 7. The tightest aspect, if there's room and it isn't the tension already shown.
  const tight = usable.find(x => x !== tense && x.orb < 2)
  if (tight && standsOut.length < 6) standsOut.push({
    card: tight.key, title: `${BODY_NAME[tight.a]} ${tight.type} ${BODY_NAME[tight.b]}`,
    note: pairNote(tight) ?? (tight.loose ? 'The closest connection of the day, whatever the birth time' : 'The closest connection in the chart, so it shows'),
    icons: [BODY_ICON[tight.a], tight.type as IconName, BODY_ICON[tight.b]],
  })
  standsOut.splice(6)

  // Name once per text, then the short name (12/20 site read: "George Roy Hill" four times in one
  // chart-ruler paragraph, because each line fills the name slot). Same short name as the page.
  const short = opts.you ? name : slug === 'your-chart' ? friendName(name) : shortName(name, slug)
  if (short !== name && name.includes(' ')) {
    const full = new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
    const once = (t: string) => { let seen = false; return t.replace(full, m => (seen ? short : ((seen = true), m))) }
    for (const c of Object.values(cards)) for (const p of c.parts ?? []) if (p.text) p.text = once(p.text)
    for (const s of standsOut) s.note = once(s.note)
  }
  // "this person" on a shared link (or a name typed in small letters) still needs a capital at the start of a sentence.
  if (!opts.you && /^[a-z]/.test(name)) {
    const start = new RegExp(`(^|[.!?]\\s+)${name[0]}(?=${name.slice(1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b)`, 'g')
    const fix = (t: string) => t.replace(start, (_m, pre: string) => pre + name[0].toUpperCase())
    for (const c of Object.values(cards)) for (const p of c.parts ?? []) if (p.text) p.text = fix(p.text)
    for (const x of standsOut) { x.title = fix(x.title); x.note = fix(x.note) }
  }

  return {
    name, hasTime, asc: hasTime ? chart.ascendant : null, mc: hasTime ? chart.midheaven : null, cusps, risingSign, day, sect: day === null ? null : CT.sect[day ? 'day' : 'night'],
    bodies, aspects, groups, numbers, tiles, bigThree, signChanges, tier, cards, noAds: opts.frontPageSkip, fortuneHouse, standsOut,
    ...(kite ? { kite } : {}),
    ...(hasTime && lilithLon != null ? { lilith: Math.round(lilithLon * 1000) / 1000 } : {}),
  }
}
