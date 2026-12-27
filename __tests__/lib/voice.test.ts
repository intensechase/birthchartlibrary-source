import done from '@/lib/content/voice-done.json'
import readings from '@/content/readings.json'
import { useCombined, isRewritten } from '@/lib/content/voice'

describe('which house text a planet card shows (12/24)', () => {
  it('a combo shows only once it is rewritten', () => {
    expect(useCombined('SUN', 'Leo', 10)).toBe(true)
    expect(useCombined('SUN', 'Taurus', 10)).toBe(false)
    expect(useCombined('SUN', 'Taurus', 5)).toBe(false)
  })

  it('knows which texts are shown whole', () => {
    expect(isRewritten('SUN_Leo')).toBe(true)
    expect(isRewritten('SUN_trine_NEPTUNE')).toBe(true)
    expect(isRewritten('SUN_NotASign')).toBe(false)
  })

  it('every listed text exists with both versions', () => {
    const rows = (Object.values(readings).find(Array.isArray) as any[]).filter(r => !r.field && r.you_text && r.description)
    const keys = new Set(rows.map(r => [r.type, r.planet, r.aspect_type, r.aspect_planet, r.sign, r.house && `H${r.house}`].filter(Boolean).join('_')))
    const listed = [...done.sign.map(k => `planet_sign_${k}`), ...done.house.map(k => `planet_house_${k}`), ...done.combined.map(k => `combined_${k}`), ...done.aspect.map(k => `aspect_pair_${k}`), ...done.angle.map(k => `angle_sign_${k}`)]
    expect(listed.filter(k => !keys.has(k))).toEqual([])
    expect(new Set(listed).size).toBe(listed.length)
  })
})
