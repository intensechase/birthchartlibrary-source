// Lesson 28's two charts (lib/intercepted.ts) against the Swiss Ephemeris, a few seconds: npx tsx scripts/check-intercepted.ts
import SwissEPH from 'sweph-wasm'
import { SWEPH_WASM_DATA_URL } from '@/lib/swisseph/wasm-data'
import { EQUATOR, EXAMPLE } from '@/lib/intercepted'
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)
;(async () => {
  const s = await SwissEPH.init(SWEPH_WASM_DATA_URL) as any, at = (armc: number, lat: number): number[] => s.swe_houses_armc(armc, lat, 23.4393, 'P').cusps
  let armc = 0, best = 9
  for (let a = 0; a < 360; a += 0.02) { const d = off(at(a, 48)[1], EXAMPLE[1]); if (d < best) { best = d; armc = a } }
  for (const [name, mine, lat] of [['48 north', EXAMPLE, 48], ['equator', EQUATOR, 0]] as const) console.log(name, 'biggest gap', Math.max(...at(armc, lat).slice(1, 13).map((c, i) => off(c, mine[i + 1]))).toFixed(2), 'degrees')
})()
