// The sky over Coyoacan on July 6, 1907, the day Frida Kahlo was born: [Sun, Moon, rising degree] every half hour
// from midnight to 11:30 p.m., from the site's own chart engine (buildChart, 12/29). Used by the Big Three lesson's
// picture (components/redesign/DaySky.tsx). Kept as numbers so the browser never loads the ephemeris.
import { SIGN_NAMES } from '@/lib/redesign/astro'

export const DAY: [number, number, number][] = [
  [103.04, 55.44, 16.53], [103.06, 55.69, 25.9], [103.08, 55.94, 34.98], [103.1, 56.19, 43.72],
  [103.12, 56.44, 52.1], [103.14, 56.7, 60.13], [103.16, 56.95, 67.84], [103.18, 57.2, 75.26],
  [103.2, 57.45, 82.44], [103.22, 57.7, 89.43], [103.24, 57.95, 96.28], [103.26, 58.2, 103.03],
  [103.28, 58.45, 109.72], [103.3, 58.7, 116.38], [103.32, 58.95, 123.06], [103.34, 59.21, 129.78],
  [103.36, 59.46, 136.54], [103.38, 59.71, 143.37], [103.4, 59.96, 150.28], [103.42, 60.21, 157.25],
  [103.43, 60.46, 164.29], [103.45, 60.71, 171.37], [103.47, 60.96, 178.47], [103.49, 61.21, 185.59],
  [103.51, 61.46, 192.68], [103.53, 61.71, 199.74], [103.55, 61.96, 206.74], [103.57, 62.21, 213.67],
  [103.59, 62.46, 220.53], [103.61, 62.71, 227.33], [103.63, 62.96, 234.06], [103.65, 63.21, 240.75],
  [103.67, 63.46, 247.42], [103.69, 63.71, 254.1], [103.71, 63.96, 260.82], [103.73, 64.21, 267.61],
  [103.75, 64.45, 274.54], [103.77, 64.7, 281.63], [103.79, 64.95, 288.94], [103.81, 65.2, 296.52],
  [103.83, 65.45, 304.41], [103.85, 65.7, 312.64], [103.87, 65.95, 321.23], [103.89, 66.2, 330.17],
  [103.91, 66.45, 339.42], [103.93, 66.7, 348.92], [103.95, 66.95, 358.56], [103.97, 67.19, 8.22],
]
export const LAST = DAY.length - 1   // 11:30 p.m.
export const BORN = 17               // 8:30 a.m., her recorded birth time (AA)

/** Where the Moon was at midnight and at the next midnight (half an hour past the last reading). */
export const MOON_DAY: [number, number] = [DAY[0][1], DAY[LAST][1] + 0.25]

const mod = (x: number, n: number) => ((x % n) + n) % n
export const signAt = (lon: number) => Math.floor(mod(lon, 360) / 30)

/** Sun, Moon and rising degree at v half hours after midnight; the space between two readings is filled in evenly. */
export function skyAt(v: number): [number, number, number] {
  const i = Math.min(LAST - 1, Math.max(0, Math.floor(v))), t = v - i
  const at = (n: 0 | 1 | 2) => mod(DAY[i][n] + (mod(DAY[i + 1][n] - DAY[i][n] + 180, 360) - 180) * t, 360)
  return [at(0), at(1), at(2)]
}

/** "8:30 a.m.", to the nearest five minutes. */
export function clockAt(v: number): string {
  const m = Math.round(v * 6) * 5, h = Math.floor(m / 60) % 24
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`
}

/** Each stretch of the day with one rising sign: where it starts and ends, in half hours. */
export const RISING_BLOCKS: { sign: number; from: number; to: number }[] = (() => {
  const out: { sign: number; from: number; to: number }[] = []
  for (let k = 0; k <= LAST * 50; k++) {
    const v = k / 50, sign = signAt(skyAt(v)[2])
    if (out[out.length - 1]?.sign !== sign) { if (out.length) out[out.length - 1].to = v; out.push({ sign, from: v, to: LAST }) }
  }
  return out
})()

export const BORN_SIGNS = skyAt(BORN).map(signAt)
export const nameOf = (sign: number) => SIGN_NAMES[sign]
