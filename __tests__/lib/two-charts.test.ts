import { existsSync, readFileSync } from 'fs'
import { autoLinkContent } from '@/lib/blog/auto-link'
import { decorate } from '@/lib/blog/lesson-decor'
import { DIEGO, FRIDA, MEETINGS, apart } from '@/lib/two-charts'

// Orbs the comparison page allows (lib/swisseph/synastry.ts).
const ORB: Record<string, [number, number]> = { conjunction: [0, 8], trine: [120, 6], opposition: [180, 8] }
test('lesson 45: every line shown is a real aspect by the site\u2019s own orbs', () => {
  for (const m of MEETINGS) {
    const [angle, orb] = ORB[m.name]
    expect(m.angle).toBe(angle)
    expect(Math.abs(apart(FRIDA[m.her], DIEGO[m.his]) - angle)).toBeLessThanOrEqual(orb)
  }
})
const file = 'drafts/blog/lessons/shipped/synastry-relationship-astrology.html'
;(existsSync(file) ? test : test.skip)('lesson 45: every still finds its place in the text', () => {
  const out = decorate('synastry-relationship-astrology', autoLinkContent(readFileSync(file, 'utf8'), [], { 'Frida Kahlo': '/celebrity-birth-charts/frida-kahlo' }))
  expect(out.match(/class="hcoin/g)).toHaveLength(5 + 8 + 4)
  expect(out.match(/dstiles/g)).toHaveLength(3)
  expect(out).toContain('Compare two charts</a>')
})
