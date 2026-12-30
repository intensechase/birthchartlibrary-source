import { ELEMENT_OF, MODE_OF, SIGN_NAMES } from '@/lib/redesign/astro'

// Facts and geometry for the zodiac ring at the top of lessons 4 to 9 (components/redesign/SignRing.tsx). Kept apart
// from lib/redesign/signs-hub.ts so the ring doesn't download every sign's text; a test holds the two together.
export const RING_ELEMENTS = ['Fire', 'Earth', 'Air', 'Water'] as const
export const RING_MODES = [
  { key: 'Cardinal', does: 'Starts', verb: 'start things' }, { key: 'Fixed', does: 'Holds', verb: 'hold' }, { key: 'Mutable', does: 'Adapts', verb: 'adapt' },
] as const

export const RING_SIGNS: { dates: string; line: string }[] = [
  { dates: 'March 21 to April 19', line: 'First sign, first in line, first to find out what happens next.' },
  { dates: 'April 20 to May 20', line: 'Slow to start, slower to let go.' },
  { dates: 'May 21 to June 20', line: 'Two of everything, and both of them talking.' },
  { dates: 'June 21 to July 22', line: 'It moves first, and usually to protect what is its own.' },
  { dates: 'July 23 to August 22', line: 'A steady light that would like to be seen.' },
  { dates: 'August 23 to September 22', line: 'The sign that sorts, fixes and files.' },
  { dates: 'September 23 to October 22', line: 'It opens the conversation and wants it to come out even.' },
  { dates: 'October 23 to November 21', line: 'Deep, still, and in no hurry to tell you anything.' },
  { dates: 'November 22 to December 21', line: 'Always aiming at the next horizon.' },
  { dates: 'December 22 to January 19', line: 'It begins the climb in midwinter and keeps going.' },
  { dates: 'January 20 to February 18', line: 'An idea it will not let go of.' },
  { dates: 'February 19 to March 20', line: 'It takes the shape of whatever holds it.' },
]

/** The one sign that is both. Elements repeat every four signs and modes every three, so there is always exactly one. */
export const signAt = (element: number, mode: number) => SIGN_NAMES.findIndex((_, i) => i % 4 === element && i % 3 === mode)

/** The sign under a tap, `deg` counted counterclockwise from the left edge of the ring, where Aries begins. With an
 *  element given, the nearest of its three signs, so no tap is dead. */
export function signUnder(deg: number, element?: number): number {
  const at = (((deg % 360) + 360) % 360) / 30
  if (element === undefined) return Math.floor(at) % 12
  const away = (i: number) => { const d = Math.abs(at - (i + 0.5)); return Math.min(d, 12 - d) }
  return [0, 1, 2].map(n => element + n * 4).sort((a, b) => away(a) - away(b))[0]
}

export const elementIndex = (sign: string) => RING_ELEMENTS.indexOf(ELEMENT_OF[sign] as (typeof RING_ELEMENTS)[number])
export const modeIndex = (sign: string) => RING_MODES.findIndex(m => m.key === MODE_OF[sign])
