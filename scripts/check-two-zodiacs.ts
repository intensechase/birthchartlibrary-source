// lib/two-zodiacs.ts against the site's engine, a few seconds: npx tsx scripts/check-two-zodiacs.ts
import SwissEPH from 'sweph-wasm'
import { SWEPH_WASM_DATA_URL } from '@/lib/swisseph/wasm-data'
import { DAYS, FRIDA_GAP, GAP, KEEPS, bothSigns, signOf, sunOn } from '@/lib/two-zodiacs'
const off = (a: number, b: number) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180)
;(async () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const swe: any = await SwissEPH.init(SWEPH_WASM_DATA_URL)
  swe.swe_set_sid_mode(1, 0, 0)   // Lahiri
  const jd = (ms: number) => ms / 864e5 + 2440587.5, sun = (j: number) => swe.swe_calc_ut(j, 0, 0)[0] as number, gap = (j: number) => swe.swe_get_ayanamsa_ut(j) as number
  console.log(`gap: 1990 ${gap(jd(Date.UTC(1990, 6, 1))).toFixed(2)} (page ${GAP}), Frida ${gap(jd(Date.UTC(1907, 6, 6, 15))).toFixed(2)} (page ${FRIDA_GAP}), 2026 ${gap(jd(Date.UTC(2026, 11, 30))).toFixed(2)}`)
  let worst = 0
  for (let d = 0; d <= DAYS; d++) worst = Math.max(worst, off(sunOn(d), sun(jd(Date.UTC(1990, 0, 1 + d, 12)))))
  console.log(`Sun through 1990: off by ${worst.toFixed(3)} degrees at most`)
  // Every birthday, start and end of the day, many years: a day whose sign can differ must carry the "close to a line" note.
  const wrong = new Set<string>(), needless = new Set(Array.from({ length: DAYS + 1 }, (_, d) => d).filter(d => bothSigns(d).close))
  let n = 0
  for (let y = 1940; y <= 2025; y += 5) for (let d = 0; d <= DAYS; d++) {
    const b = bothSigns(d), day = new Date(Date.UTC(1990, 0, 1 + d))
    for (const h of [0, 24]) {
      const j = jd(Date.UTC(y, day.getUTCMonth(), day.getUTCDate(), h)), s = sun(j); n++
      if (signOf(s) !== b.tropical || signOf(s - gap(j)) !== b.sidereal) { needless.delete(d); if (!b.close) wrong.add(`${y} day ${d}`) }
    }
  }
  console.log(`${n} births, 1940 to 2025: ${wrong.size} without the note that need it`, [...wrong].slice(0, 8).join(', '), `| ${needless.size} days carry it but never changed`)
  console.log(`${KEEPS.reduce((t, k) => t + k.to - k.from + 1, 0)} birthdays keep their sign, in ${KEEPS.length} runs`)
})()
