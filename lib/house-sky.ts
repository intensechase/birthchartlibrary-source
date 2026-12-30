import { LAST, skyAt } from '@/lib/day-sky'

// Lesson 14, "The houses" (owner 12/30): the house lines over Coyoacan through the day Frida Kahlo was born. Where houses 2 to 6
// start, every half hour, in step with DAY in lib/day-sky.ts (which has the 1st). Houses 7 to 12 start exactly opposite.
// From the site's own engine, Placidus; check with scripts/check-house-sky.ts. Numbers only, no ephemeris in the browser.
const LINES: number[][] = [
  [49.83,77.04,102.04,128.46,159.65],
  [57.68,84.04,109.03,136.22,168.63],
  [65.27,90.96,116.12,144.21,177.73],
  [72.63,97.84,123.34,152.41,186.85],
  [79.8,104.72,130.71,160.8,195.89],
  [86.81,111.62,138.25,169.33,204.79],
  [93.7,118.6,145.96,177.94,213.46],
  [100.53,125.66,153.83,186.57,221.87],
  [107.32,132.83,161.84,195.15,230],
  [114.12,140.13,169.96,203.61,237.85],
  [120.95,147.57,178.14,211.91,245.44],
  [127.85,155.12,186.33,220,252.79],
  [134.82,162.78,194.48,227.87,259.95],
  [141.89,170.52,202.55,235.53,266.96],
  [149.05,178.31,210.49,242.97,273.85],
  [156.3,186.11,218.27,250.24,280.68],
  [163.64,193.88,225.88,257.35,287.47],
  [171.04,201.58,233.33,264.34,294.27],
  [178.47,209.18,240.61,271.26,301.1],
  [185.91,216.67,247.76,278.14,308],
  [193.33,224.03,254.79,285.02,314.97],
  [200.69,231.25,261.75,291.93,322.04],
  [207.98,238.36,268.66,298.9,329.21],
  [215.19,245.37,275.56,305.97,336.46],
  [222.29,252.3,282.49,313.15,343.8],
  [229.3,259.19,289.49,320.46,351.2],
  [236.22,266.06,296.59,327.89,358.63],
  [243.08,272.96,303.82,335.45,6.07],
  [249.89,279.92,311.2,343.12,13.49],
  [256.68,286.98,318.75,350.86,20.85],
  [263.49,294.18,326.47,358.65,28.14],
  [270.35,301.56,334.35,6.45,35.34],
  [277.31,309.13,342.37,14.22,42.44],
  [284.4,316.91,350.49,21.91,49.45],
  [291.68,324.92,358.68,29.51,56.37],
  [299.17,333.14,6.87,36.99,63.23],
  [306.92,341.54,15.02,44.34,70.04],
  [314.93,350.08,23.07,51.57,76.83],
  [323.24,358.7,31,58.67,83.64],
  [331.81,7.33,38.77,65.68,90.5],
  [340.63,15.9,46.38,72.6,97.46],
  [349.62,24.35,53.81,79.49,104.56],
  [358.72,32.62,61.09,86.36,111.84],
  [7.84,40.7,68.22,93.26,119.34],
  [16.87,48.55,75.25,100.23,127.09],
  [25.75,56.19,82.2,107.29,135.11],
  [34.39,63.61,89.11,114.5,143.42],
  [42.77,70.86,96.01,121.88,152],
]

const mod = (x: number, n: number) => ((x % n) + n) % n
/** House starts, 1 to 12 (index 0 unused), v half hours after midnight. */
export function cuspsAt(v: number): number[] {
  const i = Math.min(LAST - 1, Math.max(0, Math.floor(v))), t = v - i
  const half = [skyAt(v)[2], ...LINES[i].map((a, n) => mod(a + (mod(LINES[i + 1][n] - a + 180, 360) - 180) * t, 360))]
  return [0, ...half, ...half.map(x => mod(x + 180, 360))]
}
export const widthOf = (cusps: number[], h: number) => mod(cusps[h % 12 + 1] - cusps[h], 360)
export function houseAt(cusps: number[], lon: number): number {
  for (let h = 1; h <= 12; h++) if (mod(lon - cusps[h], 360) < widthOf(cusps, h)) return h
  return 12
}
export const sunHouse = (v: number) => houseAt(cuspsAt(v), skyAt(v)[0])

/** The day as blocks, one for each house the Sun passes through. */
export const HOUSE_BLOCKS: { house: number; from: number; to: number }[] = (() => {
  const out: { house: number; from: number; to: number }[] = []
  for (let n = 0; n <= LAST * 6; n++) {
    const v = n / 6, house = sunHouse(v), last = out[out.length - 1]
    if (last?.house === house) last.to = v
    else { if (last) last.to = v; out.push({ house, from: v, to: v }) }
  }
  return out
})()
