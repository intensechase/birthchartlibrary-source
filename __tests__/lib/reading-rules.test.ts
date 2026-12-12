import { textErrors, textWarnings } from '@/lib/content/reading-rules'

describe('reading word checks', () => {
  it('flags the narrator saying "I", not a quoted person', () => {
    expect(textErrors('I think this placement is strong.')).toEqual(['"I"'])
    expect(textErrors('People read it as "just how I am" instead.')).toEqual([])
    expect(textErrors('They say “I can do it” and do.')).toEqual([])
    expect(textErrors('Born from just before World War I to the late 1930s.')).toEqual([])
  })
  it('still flags a fate word inside quotes', () => {
    expect(textErrors('Some call it "destiny".')).toEqual(['fate word'])
  })
  it('skips the third-person warning for "you" texts only', () => {
    expect(textWarnings('You lead with warmth.', false)).toContain('"you": the library is third person (a rare "you see" aside is fine)')
    expect(textWarnings('You lead with warmth.', true)).toEqual([])
  })
})
