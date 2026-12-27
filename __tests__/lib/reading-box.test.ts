import { buildReading } from '@/lib/reading/build'
import { teaserOf } from '@/lib/reading/teaser'
import type { YouTexts } from '@/lib/content/you'

const you: YouTexts = {
  ENTRIES: { 'SUN_ASC:Aries|Pisces': { plain: true, hook: '', text: 'old pair text' } },
  YOU_IN_SIGN: { SUN_Aries: 'Aries text', SUN_Taurus: 'Taurus text' }, YOU_IN_HOUSE: {}, YOU_COMBO: {}, YOU_ON_ANGLE: {}, YOU_RISING: {}, YOU_MC: {}, YOU_FORTUNE: {},
}
const box = (sun: object, risingSign: string | null) => teaserOf(buildReading(
  { bodies: [{ id: 'SUN', sign: 'Aries', deg: 25, lon: 25, house: null, ...sun }], aspects: [], bigThree: [], cards: {}, groups: [], signChanges: [], hasTime: false, risingSign, sect: null } as never,
  { date: '1990-04-15', time: null, city: 'Denver' }, null, {}, you))

describe('the "Start here" box opens with the Sun sign (12/27)', () => {
  it('with a rising sign: the Sun text, not the pair text', () => {
    expect(box({}, 'Pisces').sun).toEqual({ title: 'Sun in Aries', entry: { plain: true, hook: '', text: 'Aries text' } })
  })
  it('works without a birth time', () => {
    expect(box({}, null).sun?.title).toBe('Sun in Aries')
  })
  it('the Sun changed sign that day: no guess', () => {
    expect(box({ alt: { sign: 'Taurus', when: 'later' } }, null).sun).toBeNull()
  })
})
