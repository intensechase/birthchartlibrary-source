// Frida Kahlo's chart (July 6, 1907, 8:30 a.m., Coyoacan, AA), from the site's own engine (buildChart, 12/29), for the
// "What is a birth chart?" lesson's picture (components/redesign/BirthSky.tsx). Numbers only: no ephemeris in the browser.
export interface SkyBody { id: string; name: string; lon: number; drawn: number; inner?: boolean; means: string; label: [number, number, 'start' | 'middle' | 'end'] }

export const ASC = 143.37
/** House starts, 1 to 12 (index 0 unused), Placidus. */
export const CUSPS = [0, 143.37, 170.89, 201.42, 233.18, 264.2, 294.13, 323.37, 350.89, 21.42, 53.18, 84.2, 114.13]

// lon is the true place; drawn is nudged so the coins don't overlap, never into another sign or house (tested).
export const BODIES: SkyBody[] = [
  { id: 'SUN', name: 'Sun', lon: 103.38, drawn: 103.4, means: 'the self', label: [-20, 5, 'end'] },
  { id: 'MOON', name: 'Moon', lon: 59.71, drawn: 58, means: 'feelings and needs', label: [0, -20, 'middle'] },
  { id: 'MERCURY', name: 'Mercury', lon: 126.33, drawn: 126.3, means: 'thinking and talking', label: [-4, 28, 'middle'] },
  { id: 'VENUS', name: 'Venus', lon: 84.34, drawn: 85.8, means: 'love and taste', label: [-6, -17, 'middle'] },
  { id: 'MARS', name: 'Mars', lon: 283.39, drawn: 285, means: 'drive', label: [0, 28, 'middle'] },
  { id: 'JUPITER', name: 'Jupiter', lon: 110.44, drawn: 113, inner: true, means: 'growth and luck', label: [12, 27, 'middle'] },
  { id: 'SATURN', name: 'Saturn', lon: 357.45, drawn: 356.5, means: 'work and limits', label: [0, 28, 'middle'] },
  { id: 'URANUS', name: 'Uranus', lon: 280.61, drawn: 279, inner: true, means: 'change', label: [0, -17, 'middle'] },
  { id: 'NEPTUNE', name: 'Neptune', lon: 102.4, drawn: 97, inner: true, means: 'dreams', label: [16, 9, 'start'] },
  { id: 'PLUTO', name: 'Pluto', lon: 83.75, drawn: 81, inner: true, means: 'deep change', label: [16, 1, 'start'] },
]
export const HOUSE_WORDS = ['', 'self', 'money', 'talk and learning', 'home and family', 'fun, romance, making things', 'work and health', 'partners', 'shared money, endings', 'travel and belief', 'career', 'friends and groups', 'solitude']

const mod = (x: number, n: number) => ((x % n) + n) % n
export const signOf = (lon: number) => Math.floor(mod(lon, 360) / 30)
export const houseWidth = (h: number) => mod(CUSPS[h % 12 + 1] - CUSPS[h], 360)
export function houseOf(lon: number): number {
  for (let h = 1; h <= 12; h++) if (mod(lon - CUSPS[h], 360) < houseWidth(h)) return h
  return 12
}
