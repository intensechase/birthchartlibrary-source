// Up to three people per planet pair and aspect, for the aspect wheel. Server only (getStaticProps).
import { getListableCelebrities } from '@/lib/celebrities'
import { isFeaturable } from '@/lib/social-blocklist'
import { aspectAllDay, roughSpans } from '@/lib/day-span'
import { ASPECTS, ASPECT_ORDER, natalOrb } from '@/lib/interpretations/aspects'
import { WHEEL_BODIES, apart, pairKey, type WheelPeople } from '@/lib/aspect-wheel'

interface Planet { planet: string; longitude: number; sign: string; retrograde: boolean }
interface Row { name: string; slug: string; timed: boolean; chart_data: { planets?: Planet[] } | string }
const PER_LIST = 3

export function buildWheelPeople(rows: Row[]): WheelPeople {
  const out: WheelPeople = { people: [], by: {} }
  const at = new Map<string, number>()
  const used = new Map<string, number>()
  // Two passes over the same order: the first shows each person at most four times, so the lists don't repeat a few names.
  for (const cap of [4, Infinity]) for (const r of rows) {
    const chart = typeof r.chart_data === 'string' ? JSON.parse(r.chart_data) as { planets?: Planet[] } : r.chart_data
    const planets = (chart.planets ?? []).filter(p => (WHEEL_BODIES as readonly string[]).includes(p.planet))
    const sun = planets.find(p => p.planet === 'SUN')?.sign
    if (!sun) continue
    const spans = r.timed ? null : roughSpans(planets)
    for (let i = 0; i < planets.length; i++) for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i], b = planets[j]
      for (const s of ASPECT_ORDER) {
        const orb = natalOrb(s, a.planet, b.planet), deg = ASPECTS[s].degree
        // No birth time: only an aspect that held all day.
        if (spans ? !aspectAllDay(spans[a.planet], spans[b.planet], deg, orb) : Math.abs(apart(a.longitude, b.longitude) - deg) > orb) continue
        const list = (out.by[pairKey(a.planet, b.planet, s)] ??= [])
        const n = at.get(r.slug)
        if (list.length >= PER_LIST || (n !== undefined && list.includes(n)) || (used.get(r.slug) ?? 0) >= cap) continue
        let idx = n
        if (idx === undefined) { idx = out.people.push({ name: r.name, slug: r.slug, sign: sun }) - 1; at.set(r.slug, idx) }
        list.push(idx)
        used.set(r.slug, (used.get(r.slug) ?? 0) + 1)
      }
    }
  }
  return out
}

let cache: { at: number; data: Promise<WheelPeople> } | null = null
export function wheelPeople(): Promise<WheelPeople> {
  if (!cache || Date.now() - cache.at > 10 * 60 * 1000) {
    const data = getListableCelebrities<Row>({
      columns: 'name, slug, birth_time IS NOT NULL AS timed, chart_data',
      where: 'chart_data IS NOT NULL',
      orderBy: "LENGTH(COALESCE(bio_extended, '')) DESC, name ASC",
    }).then(rows => buildWheelPeople(rows.filter(r => isFeaturable(r.name))))
    data.catch(() => { cache = null })
    cache = { at: Date.now(), data }
  }
  return cache.data
}
