import { DISC, ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { BODIES } from '@/lib/birth-sky'

// Lesson 35: the eight phases, 45 degrees each (Rudhyar's, the same as on chart pages: PHASES in lib/redesign/texts.ts).
// "said" shortens the article's own lines and finishes "People born in this phase are said to ...".
export const EIGHT = [
  { name: 'New', said: 'act before the plan is clear' },
  { name: 'Crescent', said: 'break old patterns to start something new' },
  { name: 'First Quarter', said: 'decide, build, and push through friction' },
  { name: 'Gibbous', said: 'keep improving what is almost ready' },
  { name: 'Full', said: 'feel pulled two ways, often in relationships' },
  { name: 'Disseminating', said: 'share and teach what they\u2019ve learned' },
  { name: 'Last Quarter', said: 'question what no longer fits' },
  { name: 'Balsamic', said: 'finish things and look to what comes next' },
]
const f = (n: number) => Math.round(n * 10) / 10
const mod = (x: number, n = 360) => ((x % n) + n) % n
/** Which phase, for how far the Moon is ahead of the Sun. */
export const phaseOf = (ahead: number) => Math.floor(mod(ahead) / 45)
/** Percent of the Moon that looks lit. */
export const litAt = (ahead: number) => Math.round((1 - Math.cos(ahead * Math.PI / 180)) * 50)

export const DARK = '#39427A', LIT = '#EEF0FA'
/** The lit part of a Moon of radius r centered on 0,0, as seen from the Northern Hemisphere: lit on the right while it grows, on the left while it fades. */
export function litPath(ahead: number, r: number): string {
  const e = mod(ahead), grows = e <= 180, rx = f(Math.abs(Math.cos(e * Math.PI / 180)) * r), thin = Math.cos(e * Math.PI / 180) > 0
  return `M0 ${-r}A${r} ${r} 0 0 ${grows ? 1 : 0} 0 ${r}A${rx} ${r} 0 0 ${grows === thin ? 0 : 1} 0 ${-r}Z`
}
const face = (ahead: number, r: number) => `<circle r="${r}" fill="${DARK}"/><path d="${litPath(ahead, r)}" fill="${LIT}"/>`

// Stills, drawn as text so the article needs no script for them.
/** The Moon at the start of phase i, as a disc for a list or a paragraph. */
export const moonCoin = (i: number) => `<span class="hcoin phcoin" aria-hidden="true"><svg viewBox="-14 -14 28 28">${face(i * 45, 14)}</svg></span>`
/** Where each sign starts, for turning a chart's degrees into one number. */
export const signStarts = () => `<ul class="phstarts">${SIGN_NAMES.map((s, i) => `<li style="--k:${GROUP_COLOR[ELEMENT_OF[s]]}">${mark(s.toLowerCase(), [11, 11], 22, 'currentColor')}<span>${s}</span><b>${i * 30}</b></li>`).join('')}</ul>`
/** The four phases a calendar shows, a week apart. */
export const fourWeeks = () => `<div class="dstiles exrow mmfour phfour">${[[0, 'Start', 'New Moon'], [2, '1 week', 'First Quarter'], [4, '2 weeks', 'Full Moon'], [6, '3 weeks', 'Last Quarter']].map(([i, when, name]) =>
  `<div class="dstile"><svg viewBox="-14 -14 28 28" aria-hidden="true">${face((i as number) * 45, 14)}</svg><small class="role">${when}</small><b>${name}</b></div>`).join('')}</div>`

const lonOf = (id: string) => BODIES.find(b => b.id === id)!.lon
export const FRIDA_SUN = lonOf('SUN'), FRIDA_MOON = lonOf('MOON'), FRIDA_AHEAD = mod(FRIDA_MOON - FRIDA_SUN)
const at = (lon: number, r: number): [number, number] => { const a = (180 + lon) * Math.PI / 180; return [f(r * Math.cos(a)), f(-r * Math.sin(a))] }
const mark = (id: string, [x, y]: number[], size: number, color: string) => `<svg x="${f(x - size / 2)}" y="${f(y - size / 2)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><use href="/icons.svg?v=2#${id}"/></svg>`
/** Frida Kahlo's Sun and Moon, and the gap between them. Three hours before her birth it was 314.95 degrees, still Last Quarter (the site's engine, 12/30). */
export function fridaGap(): string {
  const ring = SIGN_NAMES.map((s, i) => `<path d="M${at(i * 30, 100).join(' ')}L${at(i * 30, 132).join(' ')}" stroke="#0F1328" stroke-width="2"/>${mark(s.toLowerCase(), at(i * 30 + 15, 116), 18, '#A3AACB')}`).join('')
  const ray = (lon: number, color: string) => `<path d="M0 0L${at(lon, 80).join(' ')}" stroke="${color}" stroke-width="2"/>`
  const gap = `<path d="M0 0L${at(FRIDA_SUN, 56).join(' ')}A56 56 0 1 0 ${at(FRIDA_MOON, 56).join(' ')}Z" fill="#5A68B8" fill-opacity=".6"/>`
  const planet = (id: string, lon: number) => { const p = at(lon, 80); return `<circle cx="${p[0]}" cy="${p[1]}" r="14" fill="${DISC[id]}"/>${mark(id.toLowerCase(), p, 19, '#12162E')}` }
  const sun = Math.floor(FRIDA_SUN), moon = Math.floor(FRIDA_MOON)
  return `<figure class="phfrida"><svg viewBox="-134 -134 268 268" role="img" aria-label="Frida Kahlo\u2019s Moon, ${Math.floor(FRIDA_AHEAD)} degrees ahead of her Sun"><circle r="132" fill="#252C58"/><circle r="100" fill="#141935"/>${ring}${gap}${ray(FRIDA_SUN, DISC.SUN)}${ray(FRIDA_MOON, DISC.MOON)}<circle r="29" fill="#141935"/>${face(FRIDA_AHEAD, 23)}${planet('SUN', FRIDA_SUN)}${planet('MOON', FRIDA_MOON)}</svg><figcaption><b>Frida Kahlo was born in the Balsamic phase</b>Her Moon is at ${moon} and her Sun is at ${sun}. <span style="white-space:nowrap">${moon} + 360 \u2212 ${sun} = ${moon + 360 - sun}</span>, just past the line at 315. Three hours earlier, the phase was still Last Quarter.</figcaption></figure>`
}
