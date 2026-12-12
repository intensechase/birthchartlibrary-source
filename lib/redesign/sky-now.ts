// The sky now (/sky): where every planet is today, the Moon, and the next two months of sky events,
// all computed from the site's ephemeris (no hand-typed dates except NASA's eclipse list).
// Dates and times are shown in US Eastern, like the home page's sky box.
import { calculateBirthChart, toJulianDay } from '@/lib/swisseph/calculate'
import { eclipseNear } from '@/lib/eclipses'

const DAY = 86400000
const HOUR = 3600000
const BODIES = ['SUN', 'MOON', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO', 'NORTH_NODE', 'CHIRON'] as const
const MOVERS = ['SUN', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO', 'CHIRON'] as const
const STATIONERS = ['MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO', 'CHIRON'] as const
export const BODY_NAME: Record<string, string> = {
  SUN: 'Sun', MOON: 'Moon', MERCURY: 'Mercury', VENUS: 'Venus', MARS: 'Mars', JUPITER: 'Jupiter', SATURN: 'Saturn',
  URANUS: 'Uranus', NEPTUNE: 'Neptune', PLUTO: 'Pluto', NORTH_NODE: 'North Node', CHIRON: 'Chiron',
}

export interface SkyBody { id: string; name: string; sign: string; degree: number; minute: number; retro: boolean }
export interface SkyEvent { iso: string; when: string; kind: 'ingress' | 'station' | 'lunation'; body: string; title: string; href: string; eclipse?: string }
export interface SkyNow {
  asOf: string            // "Monday, December 7, 2026"
  bodies: SkyBody[]
  moon: { sign: string; phase: string; lit: number; nextSign: string; nextSignWhen: string }
  events: SkyEvent[]
  days: number
}

const ET_DATE = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const ET_SHORT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric' })
const ET_TIME = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' })
const when = (d: Date) => `${ET_SHORT.format(d)}, ${ET_TIME.format(d)} ET`

async function at(t: Date) {
  const jd = await toJulianDay(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours() + t.getUTCMinutes() / 60)
  const c = await calculateBirthChart(jd, 0, 0)
  return Object.fromEntries(c.planets.map(p => [p.planet, p])) as Record<string, { longitude: number; sign: string; signDegree: number; retrograde: boolean }>
}
const elong = (s: Record<string, { longitude: number }>) => (((s.MOON.longitude - s.SUN.longitude) % 360) + 360) % 360

// Narrow a change between lo (before) and hi (after) to about a minute.
async function refine(lo: number, hi: number, changed: (t: Date) => Promise<boolean>): Promise<Date> {
  while (hi - lo > 60000) {
    const mid = (lo + hi) / 2
    if (await changed(new Date(mid))) hi = mid; else lo = mid
  }
  return new Date(hi)
}

function phaseName(e: number): string {
  if (e < 12 || e >= 348) return 'New moon'
  if (e < 80) return 'Waxing crescent'
  if (e < 100) return 'First quarter'
  if (e < 168) return 'Waxing gibbous'
  if (e < 192) return 'Full moon'
  if (e < 260) return 'Waning gibbous'
  if (e < 280) return 'Last quarter'
  return 'Waning crescent'
}

// Where each event sends the reader: the page that owns the topic (docs/site/2-topic-homes.md).
const RETRO_HOME: Record<string, string> = { MERCURY: '/blog/mercury-retrograde-meaning', VENUS: '/blog/venus-retrograde', MARS: '/blog/mars-retrograde' }
const signHref = (sign: string) => `/zodiac-signs/${sign.toLowerCase()}`

export async function buildSkyNow(now = new Date(), days = 60): Promise<SkyNow> {
  const start = now.getTime()
  const cur = await at(now)
  const bodies: SkyBody[] = BODIES.map(id => {
    const p = cur[id]
    return { id, name: BODY_NAME[id], sign: p.sign, degree: Math.floor(p.signDegree), minute: Math.floor((p.signDegree % 1) * 60), retro: id !== 'NORTH_NODE' && p.retrograde }
  })

  const e0 = elong(cur)
  const lit = Math.round(((1 - Math.cos((e0 * Math.PI) / 180)) / 2) * 100)
  // The Moon changes sign every two to three days: find the next change by the hour.
  let moonNext = { sign: cur.MOON.sign, t: now }
  for (let h = 1; h <= 72; h++) {
    const t = start + h * HOUR
    const s = await at(new Date(t))
    if (s.MOON.sign !== cur.MOON.sign) {
      const from = cur.MOON.sign
      moonNext = { sign: s.MOON.sign, t: await refine(t - HOUR, t, async x => (await at(x)).MOON.sign !== from) }
      break
    }
  }

  // Scan the coming days every 6 hours, then narrow each change to the minute.
  const events: SkyEvent[] = []
  let prev = cur, prevE = e0
  const STEP = 6 * HOUR
  for (let t = start + STEP; t <= start + days * DAY; t += STEP) {
    const s = await at(new Date(t))
    const e = elong(s)
    for (const id of MOVERS) {
      if (s[id].sign !== prev[id].sign) {
        const from = prev[id].sign
        const exact = await refine(t - STEP, t, async x => (await at(x))[id].sign !== from)
        const sign = s[id].sign
        const title = id === 'SUN' ? `Sun enters ${sign}: ${sign} season begins` : `${BODY_NAME[id]} enters ${sign}${s[id].retrograde ? ' (moving backward)' : ''}`
        events.push({ iso: exact.toISOString(), when: when(exact), kind: 'ingress', body: id, title, href: id === 'SUN' ? signHref(sign) : `/astrology-planets/${id.toLowerCase()}` })
      }
    }
    for (const id of STATIONERS) {
      if (s[id].retrograde !== prev[id].retrograde) {
        const r = s[id].retrograde
        const exact = await refine(t - STEP, t, async x => (await at(x))[id].retrograde === r)
        const deg = Math.floor(s[id].signDegree)
        events.push({
          iso: exact.toISOString(), when: when(exact), kind: 'station', body: id,
          title: `${BODY_NAME[id]} turns ${r ? 'retrograde' : 'direct'} at ${deg} degree${deg === 1 ? '' : 's'} ${s[id].sign}`,
          href: RETRO_HOME[id] ?? '/blog/retrograde-planet-in-birth-chart',
        })
      }
    }
    const full = prevE < 180 && e >= 180, nw = prevE > 300 && e < 60
    if (full || nw) {
      const exact = await refine(t - STEP, t, async x => { const k = elong(await at(x)); return full ? k >= 180 : k < 60 })
      const k = await at(exact)
      const ecl = eclipseNear(exact)
      events.push({
        iso: exact.toISOString(), when: when(exact), kind: 'lunation', body: 'MOON',
        title: `${full ? 'Full moon' : 'New moon'} in ${k.MOON.sign}`,
        href: ecl ? '/blog/eclipse-season-what-eclipses-mean' : '/blog/moon-phases-meaning',
        ...(ecl ? { eclipse: ecl.kind } : {}),
      })
    }
    prev = s; prevE = e
  }
  events.sort((a, b) => a.iso.localeCompare(b.iso))

  return {
    asOf: ET_DATE.format(now),
    bodies,
    moon: { sign: cur.MOON.sign, phase: phaseName(e0), lit, nextSign: moonNext.sign, nextSignWhen: when(moonNext.t) },
    events,
    days,
  }
}
