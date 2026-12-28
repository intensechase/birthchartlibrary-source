// Which aspects to the rising point and the Midheaven a chart shows (owner 12/28). They read on the Rising and
// Midheaven cards; the planet's card only links there, so each text has one home. A planet ON an angle (conjunction)
// keeps its reading on the planet's own card (celeb-view.ts), and the angle's card links to it.
// These points move about 1 degree every 4 minutes, so only close aspects count, and only a few per card.
import { ASPECTS } from '@/lib/interpretations/aspects'

export const ANGLE_ORB = 3
export const ANGLE_MAX = 3
/** A planet this close to the point is "on" it (the same limit as the planet cards). */
export const ON_ANGLE_ORB = 5

export interface AngleAspect { id: string; type: string; orb: number }

const apart = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

/** Planets on the point, closest first. */
export function onAngle(bodies: { id: string; lon: number }[], point: number): AngleAspect[] {
  return bodies.map(b => ({ id: b.id, type: 'conjunction', orb: apart(b.lon, point) }))
    .filter(x => x.orb <= ON_ANGLE_ORB).sort((x, y) => x.orb - y.orb)
}

/** The closest oppositions, trines, squares, and sextiles to the point that have a text. */
export function angleAspects(bodies: { id: string; lon: number }[], point: number, hasText: (id: string, type: string) => boolean): AngleAspect[] {
  return bodies.flatMap(b => ['opposition', 'trine', 'square', 'sextile'].map(type => ({ id: b.id, type, orb: Math.abs(apart(b.lon, point) - ASPECTS[type as keyof typeof ASPECTS].degree) })))
    .filter(x => x.orb <= ANGLE_ORB && hasText(x.id, x.type)).sort((x, y) => x.orb - y.orb).slice(0, ANGLE_MAX)
}
