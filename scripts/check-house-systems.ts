// Frida Kahlo's houses in each system (lib/house-systems.ts) against the Swiss Ephemeris, a few seconds: npx tsx scripts/check-house-systems.ts
import SwissEPH from 'sweph-wasm'
import { SWEPH_WASM_DATA_URL } from '@/lib/swisseph/wasm-data'
import { BODIES, CUSPS } from '@/lib/birth-sky'
import { houseAt } from '@/lib/house-sky'
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)
;(async () => {
  const s = await SwissEPH.init(SWEPH_WASM_DATA_URL) as any
  const jd = (min: number) => s.swe_julday(1907, 7, 6, 15 + (6.6 + min) / 60, 1)
  const cusps = (sys: string, min = 0): number[] => s.swe_houses(jd(min), 19.35, -99.16, sys).cusps
  console.log('Placidus against her stored chart, biggest gap', Math.max(...CUSPS.slice(1).map((c, i) => off(c, cusps('P')[i + 1]))).toFixed(2), 'degrees')
  for (const [sys, name] of [['W', 'Whole Sign'], ['A', 'Equal'], ['P', 'Placidus'], ['R', 'Regiomontanus'], ['K', 'Koch'], ['O', 'Porphyry'], ['C', 'Campanus']])
    console.log(name.padEnd(14), BODIES.map(b => `${b.name} ${houseAt(cusps(sys), b.lon)}`).join(', '), '| widths', cusps(sys).slice(1, 7).map((c, i) => Math.round((((cusps(sys)[i + 2] - c) % 360) + 360) % 360)).join(' '))
  for (const min of [0, 1]) console.log(`8:3${min} a.m., 11th house starts`, cusps('P', min)[11].toFixed(2))
})()
