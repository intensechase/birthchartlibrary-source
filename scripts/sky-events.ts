// Sky events for a calendar year, computed with BCL's own Swiss Ephemeris wrapper.
// Usage: npx tsx scripts/sky-events.ts 2027 > /tmp/sky-2027.txt
// Hourly scan in UTC. Prints sign ingresses, retrograde/direct stations, and new/full moons with the
// Sun's distance from the lunar node (under ~18 deg for a new moon or ~12 deg for a full moon = eclipse
// candidate; always confirm eclipse type and date against NASA: https://eclipse.gsfc.nasa.gov/).
// Used for the blog's dated posts (docs/BLOG-FRAMEWORK.md). Not part of the site build.
import { calculateBirthChart, toJulianDay } from '../lib/swisseph/calculate'

const year = Number(process.argv[2] || new Date().getUTCFullYear())
const BODIES = ['SUN', 'MERCURY', 'VENUS', 'MARS', 'JUPITER', 'SATURN', 'URANUS', 'NEPTUNE', 'PLUTO', 'CHIRON', 'NORTH_NODE']
const fmt = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'

async function at(d: Date) {
  const jd = await toJulianDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours())
  const c = await calculateBirthChart(jd, 0, 0)
  const m: Record<string, { lon: number; sign: string; rx: boolean }> = {}
  for (const p of c.planets) m[p.planet] = { lon: p.longitude, sign: p.sign, rx: p.retrograde }
  return m
}

async function main() {
  const start = Date.UTC(year - 1, 11, 31, 0)
  const end = Date.UTC(year + 1, 0, 1, 0)
  let prev = await at(new Date(start))
  let prevElong = ((prev.MOON.lon - prev.SUN.lon) + 360) % 360
  for (let t = start + 3600e3; t <= end; t += 3600e3) {
    const d = new Date(t)
    const cur = await at(d)
    for (const b of BODIES) {
      if (cur[b].sign !== prev[b].sign) console.log(`${fmt(d)}  INGRESS  ${b} enters ${cur[b].sign}${cur[b].rx ? ' (retrograde)' : ''}`)
      if (b !== 'SUN' && b !== 'NORTH_NODE' && cur[b].rx !== prev[b].rx)
        console.log(`${fmt(d)}  STATION  ${b} ${cur[b].rx ? 'turns RETROGRADE' : 'turns DIRECT'} at ${cur[b].sign} ${(cur[b].lon % 30).toFixed(1)}`)
    }
    const el = ((cur.MOON.lon - cur.SUN.lon) + 360) % 360
    const node = cur.NORTH_NODE.lon
    const a = Math.abs(((cur.SUN.lon - node + 540) % 360) - 180)
    const distNode = Math.min(a, 180 - a)
    if (prevElong > 300 && el < 60) console.log(`${fmt(d)}  NEW MOON  in ${cur.MOON.sign} ${(cur.MOON.lon % 30).toFixed(1)}  node dist ${distNode.toFixed(1)}`)
    if (prevElong < 180 && el >= 180) console.log(`${fmt(d)}  FULL MOON in ${cur.MOON.sign} ${(cur.MOON.lon % 30).toFixed(1)}  node dist ${distNode.toFixed(1)}`)
    prev = cur
    prevElong = el
  }
}
main()
