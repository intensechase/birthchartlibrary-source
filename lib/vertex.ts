import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'

// Lesson 33, the Vertex (1/1/2027). Example: Chris Pratt, born June 21, 1979, 4:31 p.m., Virginia, Minnesota, rated AA. Numbers from the
// site's engine; check with scripts/check-vertex.ts.
export const LAT = 47.5233, RISE = 216.57, MC = 137.25, VERTEX = 73.27, VENUS = 72.33, HOUSE = 8
export const WHITE = '#EEF0FA', INK = '#12162E', RISING = '#9AA8FF'
const f = (n: number) => Math.round(n * 10) / 10

/** One line a sign, short forms of our own Vertex readings. */
export const LINES = [
  'Someone who shows up fast and pushes you to be brave. You stop waiting.',
  'Someone steady, who helps you slow down and trust what lasts.',
  'It starts with a conversation. Someone says a thing that changes how you think.',
  'Someone who feels like home, sooner than makes sense.',
  'Someone who really sees you, and gets you to make something.',
  'You meet while doing something useful, and it grows from there.',
  'Someone who shows you who you are, by how the two of you get along.',
  'Someone who sees past the surface. It goes deep, and it changes you.',
  'Someone from far away, or with another way of thinking, who makes your world bigger.',
  'Someone older or in charge, who hands you something serious to build.',
  'Someone unusual, from a direction you weren\u2019t looking.',
  'A meeting that feels like a coincidence, or as if you\u2019d met before.',
]

// His real sky, looking south: east on the left and west on the right, like a chart. [east, north, up]
const Q = Math.PI / 180, TILT = 23.442 * Q, PHI = LAT * Q, RA = Math.atan2(Math.sin(MC * Q) * Math.cos(TILT), Math.cos(MC * Q))
type V3 = [number, number, number]
export const sky = (lon: number): V3 => {
  const L = lon * Q, d = Math.asin(Math.sin(TILT) * Math.sin(L)), h = RA - Math.atan2(Math.sin(L) * Math.cos(TILT), Math.cos(L))
  return [-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(PHI) - Math.cos(d) * Math.cos(h) * Math.sin(PHI), Math.sin(d) * Math.sin(PHI) + Math.cos(d) * Math.cos(h) * Math.cos(PHI)]
}
const UP = 43 * Q, R = 160, CY = 176
const flat = ([e, n, u]: V3): [number, number] => [f(180 - e * R), f(CY - R * (u * Math.cos(UP) - n * Math.sin(UP)))]
const line = (a: number, b: number, fn: (x: number) => V3) => `M${Array.from({ length: 61 }, (_, i) => flat(fn(a + ((b - a) * i) / 60)).join(' ')).join('L')}`
const arch = (a: number): V3 => [Math.cos(a * Q), 0, Math.sin(a * Q)], ground = (a: number): V3 => [Math.cos(a * Q), Math.sin(a * Q), 0]
const glyph = (n: string, [x, y]: [number, number], s: number, c: string) => `<svg x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${n.toLowerCase()}"></use></svg>`
const say = (x: number, y: number, t: string, c: string, a = 'middle', s = 16) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" font-size="${s}" font-weight="700" fill="${c}" stroke="#141935" stroke-width="5" paint-order="stroke">${t}</text>`

/** The zodiac and the overhead arch crossing in the west. Drawn as text, so the article needs no script for it. */
export function archStill(): string {
  const s = Math.floor(VERTEX / 30), c = GROUP_COLOR[ELEMENT_OF[SIGN_NAMES[s]]], v = flat(sky(VERTEX)), r = flat(sky(RISE))
  return `<figure class="vxarch"><svg viewBox="0 0 360 296" role="img" aria-label="The sky when Chris Pratt was born. The zodiac rises in the east and crosses the overhead arch in the west, in Gemini.">` +
    `<path d="${line(0, 360, ground)}Z" fill="#1F2750" stroke="#59639F" stroke-width="2"/><path d="${line(0, 180, arch)}" fill="#33407F" fill-opacity=".35"/>` +
    `<path d="${line(RISE, RISE - 180, sky)}" fill="none" stroke="#4A5490" stroke-width="24"/><path d="${line(s * 30, s * 30 + 30, sky)}" fill="none" stroke="${c}" stroke-width="24"/>` +
    SIGN_NAMES.map((n, i) => { const p = sky(i * 30 + 15); return p[2] > 0.06 && i !== s ? glyph(n, flat(p), 18, '#C3CBFF') : '' }).join('') +
    `<path d="${line(0, 180, arch)}" fill="none" stroke="${WHITE}" stroke-width="4"/>` + say(180, CY - R * Math.cos(UP) + 24, 'Arch overhead', WHITE) +
    `<circle cx="180" cy="${CY}" r="5" fill="${WHITE}"/>` + say(180, CY + 22, 'You', WHITE) + say(46, CY + 66, 'East', '#C3CBFF') + say(314, CY + 66, 'West', '#C3CBFF') +
    `<circle cx="${r[0]}" cy="${r[1]}" r="9" fill="${RISING}" stroke="#141935" stroke-width="2"/>` + say(r[0] + 15, r[1] + 12, 'Rising', RISING, 'start') +
    `<circle cx="${v[0]}" cy="${v[1]}" r="17" fill="${WHITE}" stroke="#141935" stroke-width="2"/><text x="${v[0]}" y="${f(v[1] + 5.5)}" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">Vx</text>` +
    say(v[0] - 24, v[1] + 8, 'Vertex', WHITE, 'end') +
    `</svg><figcaption>The sky when Chris Pratt was born. The wide band is the zodiac, and it crosses the arch in Gemini (gold).</figcaption></figure>`
}

/** Rising goes out, Vertex comes in. */
export function twoWays(): string {
  const pic = (out: boolean) => {
    const c = out ? RISING : WHITE, [x1, x2] = out ? [84, 30] : [166, 116]
    return `<svg viewBox="0 0 200 84" aria-hidden="true"><path d="M${x1} 42H${x2}M${x2 + 13} 30L${x2} 42L${x2 + 13} 54" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="42" r="6" fill="${WHITE}"/><text x="100" y="74" text-anchor="middle" font-size="17" font-weight="700" fill="${WHITE}">You</text></svg>`
  }
  return `<div class="fatwo orpair vxways"><div class="dstiles"><div class="dstile">${pic(true)}<b>Rising</b><small>You go out to the world</small></div><div class="dstile">${pic(false)}<b>Vertex</b><small>The world comes to you</small></div></div></div>`
}
