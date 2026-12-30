import { contactPeople, fillNames } from '@/lib/names-in-text'
import { shortNames } from '@/lib/short-name'

const T = 'It pulls. {MARS} moves too fast for {VENUS}. {VENUS} waits. {MARS:who} slowing down, {VENUS:who} saying what {VENUS:they} {VENUS:want|want}.'

describe('names in a comparison text', () => {
  it('names each planet by its owner, whichever side it is on', () => {
    const want = 'It pulls. Kel’s Mars moves too fast for your Venus. Your Venus waits. Kel slowing down, you saying what you want.'
    expect(fillNames(T, contactPeople({ planet1: 'VENUS', planet2: 'MARS' }, 'You', 'Kel'))).toBe(want)
    expect(fillNames(T, contactPeople({ planet1: 'MARS', planet2: 'VENUS' }, 'Kel', 'You'))).toBe(want)
  })
  it('reads right with two names', () => {
    expect(fillNames(T, { VENUS: 'Aniston', MARS: 'Pitt' }))
      .toBe('It pulls. Pitt’s Mars moves too fast for Aniston’s Venus. Aniston’s Venus waits. Pitt slowing down, Aniston saying what they want.')
  })
  it('matches the verb and the small words to "you"', () => {
    const t = '{MOON:who} {MOON:feels|feel} safe in {MOON:their} own home, and {SUN:whose} plans suit {MOON:them}.'
    expect(fillNames(t, { MOON: 'You', SUN: 'Kel' })).toBe('You feel safe in your own home, and Kel’s plans suit you.')
    expect(fillNames(t, { MOON: 'Kel', SUN: 'You' })).toBe('Kel feels safe in their own home, and your plans suit them.')
  })
  it('starts sentences and paragraphs with a capital, but not after three dots', () => {
    expect(fillNames('{SUN:who}.\n\n{SUN:who}! {SUN:who} talks... {SUN:who} waits: {SUN:who}.', { SUN: 'You' }))
      .toBe('You.\n\nYou! You talks... you waits: you.')
    expect(fillNames('{SUN} leads.', { SUN: 'de Armas' })).toBe('De Armas’s Sun leads.')
  })
  it('handles the stand-ins for a name nobody gave', () => {
    expect(fillNames('{SUN} meets {MOON}.', { SUN: 'Someone', MOON: 'Kel' })).toBe('The other person’s Sun meets Kel’s Moon.')
    expect(fillNames('{SUN} meets {MOON}.', { SUN: 'Kel', MOON: 'Someone' })).toBe('Kel’s Sun meets the other person’s Moon.')
    expect(fillNames('{SUN} meets {MOON}.', { SUN: 'First person', MOON: 'Second person' })).toBe('The first person’s Sun meets the second person’s Moon.')
    expect(shortNames({ name: 'First person' }, { name: 'Second person' })).toEqual(['First person', 'Second person'])
  })
  it('names the owner of the house', () => {
    expect(fillNames('{SUN} lights up {OTHER:whose} home, and {OTHER:who} {OTHER:notices|notice}.', { SUN: 'Kel', OTHER: 'You' }))
      .toBe('Kel’s Sun lights up your home, and you notice.')
  })
  it('calls the pair "you two" when the reader is one of them', () => {
    const t = '{PAIR} text more than {PAIR:they|you} need to. Then {PAIR:the two|you two} rest.'
    const mine = 'You two text more than you need to. Then you two rest.'
    const theirs = 'These two text more than they need to. Then the two rest.'
    expect(fillNames(t, { SUN: 'Kel', OTHER: 'You' })).toBe(mine)
    expect(fillNames(t, { SUN: 'Pitt', MOON: 'Aniston' })).toBe(theirs)
    const same = { planet1: 'VENUS', planet2: 'VENUS' }
    expect(fillNames(t, contactPeople(same, 'Kel', 'You'))).toBe(mine)
    expect(fillNames(t, contactPeople(same, 'Pitt', 'Aniston'))).toBe(theirs)
  })
  it('never shows a mark, and leaves other text alone', () => {
    expect(fillNames('Then {MARS} and {MARS:typo} and {OTHER}.', {})).toBe('Then the Mars person and the Mars person and the other person.')
    const old = "The Mars person moves too fast for the Venus person's taste. It costs $1 & more."
    expect(fillNames(old, { MARS: 'Kel', VENUS: 'You' })).toBe(old)
    expect(fillNames('{MARS} runs.', { MARS: '$& {VENUS}' })).toBe('$& {VENUS}’s Mars runs.')
  })
})
