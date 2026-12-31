// sweph-wasm bundles its own ephemeris data — no .se1 files needed locally.
// Initialize once and reuse the instance (singleton).

import { SWEPH_WASM_DATA_URL } from './wasm-data'
import { SEAS_18_DATA, SEAS_12_DATA } from './ephe-data'
import { SEAS_00_DATA } from './ephe-data-00'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let swe: any = null

// One shared start: a list asks for many people at once, and right after a restart each of them used to start its own engine (12/30).
let starting: Promise<unknown> | null = null

async function getSwe() {
  if (swe) return swe
  starting ??= start().catch(err => { starting = null; throw err }) // a failed start can be tried again
  await starting
  return swe
}

async function start() {
  const SwissEPH = (await import('sweph-wasm')).default
  // WASM binary is inlined at build time as a data: URL — no filesystem access needed.
  const s = await SwissEPH.init(SWEPH_WASM_DATA_URL)
  // Write seas_18.se1 into the WASM virtual FS root — SE searches '.' first.
  // Avoids any fetch/filesystem access; data is inlined at build time.
  s.wasm.FS.writeFile('seas_18.se1', SEAS_18_DATA)
  s.wasm.FS.writeFile('seas_12.se1', SEAS_12_DATA)
  s.wasm.FS.writeFile('seas_00.se1', SEAS_00_DATA)
  stopLeak(s)
  swe = s // only once it is ready
}

// sweph-wasm never frees the error buffer of a planet call, so the engine runs out
// of memory after about 39,000 charts and stays broken until a restart (2026-11-23).
// Same calls, same results, with the memory freed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function stopLeak(s: any) {
  const w = s.wasm
  const read = (ptr: number, n: number): number[] => Array.from({ length: n }, (_, i) => w.getValue(ptr + i * 8, 'double'))
  s.swe_calc_ut = (jd: number, id: number, flags: number) => {
    const out = w._malloc(6 * 8), err = w._malloc(256)
    try {
      if (w._swe_calc_ut(jd, id, flags, out, err) < 0) throw new Error(`swe_calc_ut ${id}`)
      return read(out, 6)
    } finally { w._free(out); w._free(err) }
  }
  s.swe_houses = (jd: number, lat: number, lng: number, hsys: string) => {
    const cusps = w._malloc(37 * 8), ascmc = w._malloc(10 * 8)
    try {
      if (w._swe_houses(jd, lat, lng, hsys.charCodeAt(0), cusps, ascmc) < 0) throw new Error('swe_houses')
      return { cusps: read(cusps, 13), ascmc: read(ascmc, 8) }
    } finally { w._free(cusps); w._free(ascmc) }
  }
}

export const PLANET_IDS: Record<string, number> = {
  SUN:        0,
  MOON:       1,
  MERCURY:    2,
  VENUS:      3,
  MARS:       4,
  JUPITER:    5,
  SATURN:     6,
  URANUS:     7,
  NEPTUNE:    8,
  PLUTO:      9,
  NORTH_NODE: 11, // SE_TRUE_NODE
  CHIRON:     15, // requires seas_18.se1, served from /public/ephe/
  LILITH:     12, // SE_MEAN_APOG, mean Black Moon Lilith. It was 13 (true Lilith) until 2026-11-24; 12 matches Astrodienst's 2027 ephemeris
}

export const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer',
  'Leo', 'Virgo', 'Libra', 'Scorpio',
  'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const

export type Sign = typeof SIGNS[number]
export type PlanetName = keyof typeof PLANET_IDS

export interface PlanetPosition {
  planet: PlanetName
  longitude: number   // 0–360 ecliptic longitude
  sign: Sign
  signDegree: number  // degrees within the sign (0–30)
  house: number       // 1–12
  retrograde: boolean
}

export interface BirthChartData {
  planets: PlanetPosition[]
  houseCusps: number[]   // index 1–12 are the 12 house cusps
  ascendant: number
  midheaven: number
  ascendantSign: Sign
  midheavenSign: Sign
  vertex?: number
  vertexSign?: Sign
  partOfFortune?: number
  partOfFortuneSign?: Sign
}

function longitudeToSign(longitude: number): { sign: Sign; degree: number } {
  const signIndex = Math.floor(longitude / 30) % 12
  return { sign: SIGNS[signIndex], degree: longitude % 30 }
}

export function houseForLongitude(longitude: number, cusps: number[]): number {
  // cusps[1]–cusps[12] are the 12 house cusp longitudes
  for (let i = 1; i <= 12; i++) {
    const current = cusps[i]
    const next = cusps[i === 12 ? 1 : i + 1]
    if (current < next) {
      if (longitude >= current && longitude < next) return i
    } else {
      // Boundary crosses 0° Aries
      if (longitude >= current || longitude < next) return i
    }
  }
  return 1
}

/** Only the Moon's sign, for lists: the same calculation as a full chart, without the other planets and the houses. */
export async function moonSignAt(julianDay: number): Promise<Sign | null> {
  const s = await getSwe()
  const lon: number = s.swe_calc_ut(julianDay, PLANET_IDS.MOON, 4 | 256)[0]
  return isFinite(lon) ? longitudeToSign(lon).sign : null
}

/** Only the Sun's sign, for the same lists. */
export async function sunSignAt(julianDay: number): Promise<Sign | null> {
  const s = await getSwe()
  const lon: number = s.swe_calc_ut(julianDay, PLANET_IDS.SUN, 4 | 256)[0]
  return isFinite(lon) ? longitudeToSign(lon).sign : null
}

export async function calculateBirthChart(
  julianDay: number,
  latitude: number,
  longitude: number
): Promise<BirthChartData> {
  const s = await getSwe()

  // Placidus ('P') fails above ~66° latitude — fall back to Whole Sign ('W')
  let housesResult: { cusps: number[]; ascmc: number[] }
  try {
    housesResult = s.swe_houses(julianDay, latitude, longitude, 'P')
  } catch {
    housesResult = s.swe_houses(julianDay, latitude, longitude, 'W')
  }
  const cusps: number[] = housesResult.cusps   // 1-indexed
  const ascendant: number = housesResult.ascmc[0]
  const midheaven: number = housesResult.ascmc[1]
  const vertex: number = housesResult.ascmc[3]

  // SEFLG_MOSEPH (4) = built-in Moshier ephemeris, no .se1 files needed
  // SEFLG_SPEED  (256) = include speed/retrograde data
  const flags = 4 | 256

  const planetResults = await Promise.all(
    Object.entries(PLANET_IDS).map(async ([name, id]) => {
      try {
        // Returns [longitude, latitude, distance, lonSpeed, latSpeed, distSpeed]
        const result: number[] = s.swe_calc_ut(julianDay, id, flags)
        const lon = result[0]
        if (!isFinite(lon)) return null
        const retrograde = result[3] < 0
        const { sign, degree } = longitudeToSign(lon)
        if (!sign) return null
        const house = houseForLongitude(lon, cusps)
        return {
          planet: name as PlanetName,
          longitude: lon,
          sign,
          signDegree: degree,
          house,
          retrograde,
        }
      } catch {
        return null
      }
    })
  )
  const planets: PlanetPosition[] = planetResults.filter((p): p is PlanetPosition => p !== null)

  const sunLon = planets.find(p => p.planet === 'SUN')?.longitude ?? 0
  const moonLon = planets.find(p => p.planet === 'MOON')?.longitude ?? 0
  const partOfFortune = (ascendant + moonLon - sunLon + 360) % 360

  return {
    planets,
    houseCusps: cusps,
    ascendant,
    midheaven,
    ascendantSign: longitudeToSign(ascendant).sign,
    midheavenSign: longitudeToSign(midheaven).sign,
    vertex,
    vertexSign: longitudeToSign(vertex).sign,
    partOfFortune,
    partOfFortuneSign: longitudeToSign(partOfFortune).sign,
  }
}

export function toJulianDay(
  year: number,
  month: number,
  day: number,
  utcHour: number // decimal, e.g. 14.5 = 14:30
): Promise<number> {
  return getSwe().then((s: { swe_julday: (y: number, m: number, d: number, h: number, g: number) => number }) =>
    s.swe_julday(year, month, day, utcHour, 1) // 1 = SE_GREG_CAL
  )
}
