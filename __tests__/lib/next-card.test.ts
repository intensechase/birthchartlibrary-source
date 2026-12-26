import { nextCard, READING_ORDER, BODY_ORDER } from '@/lib/redesign/astro'

const all = () => true

describe('nextCard', () => {
  it('reads Sun, Moon, Rising, Mercury', () => {
    expect(nextCard('sun', all)).toBe('moon')
    expect(nextCard('moon', all)).toBe('rising')
    expect(nextCard('rising', all)).toBe('mercury')
    expect(nextCard('pluto', all)).toBe('north-node')
  })
  it('goes from the Midheaven to the houses, and stops after the 12th', () => {
    expect(nextCard('chiron', all)).toBe('midheaven')
    expect(nextCard('midheaven', all)).toBe('house-1')
    expect(nextCard('house-12', all)).toBeNull()
  })
  it('skips cards a chart without a birth time does not have', () => {
    const untimed = (k: string) => k !== 'rising' && k !== 'midheaven' && !k.startsWith('house-')
    expect(nextCard('moon', untimed)).toBe('mercury')
    expect(nextCard('chiron', untimed)).toBeNull()
  })
  it('has nothing to add on an aspect card', () => {
    expect(nextCard('sun-trine-moon', k => k !== 'sun-trine-moon')).toBeNull()
  })
  it('covers every body once', () => {
    expect([...READING_ORDER].sort()).toEqual([...BODY_ORDER, 'RISING', 'MIDHEAVEN'].sort())
  })
})
