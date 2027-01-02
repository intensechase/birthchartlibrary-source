import { firstSentences } from '@/lib/first-sentences'
import { aOrAn } from '@/lib/a-or-an'

describe('firstSentences', () => {
  it('takes two sentences from the first paragraph only', () => {
    expect(firstSentences('One. Two. Three.\n\nFour.')).toBe('One. Two.')
    expect(firstSentences('One.\n\nTwo.')).toBe('One.')
  })
  it('never stops inside a quotation', () => {
    expect(firstSentences('He said no. "I didn\'t want it. I told them so." Then he did it.')).toBe('He said no. "I didn\'t want it. I told them so."')
    expect(firstSentences('He said no. “Not me. Not now.” Then he did it.')).toBe('He said no. “Not me. Not now.”')
  })
  it('still cuts when a quotation never closes', () => {
    expect(firstSentences('He said no. "Not me. Not now. Not ever.')).toBe('He said no. "Not me.')
  })
  it('reads through short forms, initials, and decimals', () => {
    expect(firstSentences('It reached No. 1 in May. It sold 2.1 million. More.')).toBe('It reached No. 1 in May. It sold 2.1 million.')
    expect(firstSentences('The Notorious B.I.G. was born in Brooklyn. He rapped. More.')).toBe('The Notorious B.I.G. was born in Brooklyn. He rapped.')
  })
  it('goes on when the next word is lowercase', () => {
    expect(firstSentences('Her song "Mooo!" went viral. It was a joke. More.')).toBe('Her song "Mooo!" went viral. It was a joke.')
  })
})

test('aOrAn', () => {
  expect(['Earth', 'Air', 'Ox', 'Aries', 'Fire', 'Rat'].map(aOrAn)).toEqual(['an Earth', 'an Air', 'an Ox', 'an Aries', 'a Fire', 'a Rat'])
})
