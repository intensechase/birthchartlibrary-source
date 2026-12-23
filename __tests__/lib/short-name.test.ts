import { friendName, shortName, shortNames } from '@/lib/short-name'

describe('the name people say out loud', () => {
  it('is the last name unless it is listed', () => {
    expect(shortName('Carey Hart', 'carey-hart')).toBe('Hart')
    expect(shortName('Oprah Winfrey', 'oprah-winfrey')).toBe('Oprah')
    expect(shortName('Robert De Niro', 'robert-de-niro')).toBe('De Niro')
    expect(shortName('Martin Luther King Jr.', 'martin-luther-king-jr')).toBe('King')
    expect(shortName('Cher', 'cher')).toBe('Cher')
    expect(shortName('Wendy (Red Velvet)', 'wendy-red-velvet')).toBe('Wendy')
  })

  it('uses first names for two people who share one, and for visitors', () => {
    expect(shortNames({ name: 'Pink', slug: 'pink' }, { name: 'Carey Hart', slug: 'carey-hart' })).toEqual(['Pink', 'Hart'])
    expect(shortNames({ name: 'David Beckham', slug: 'david-beckham' }, { name: 'Victoria Beckham', slug: 'victoria-beckham' })).toEqual(['David', 'Victoria'])
    expect(shortNames({ name: 'Jada Pinkett Smith', slug: 'jada-pinkett-smith' }, { name: 'Will Smith', slug: 'will-smith' })).toEqual(['Jada', 'Will'])
    expect(shortNames({ name: 'Sarah Miller' }, { name: 'Tim McGraw', slug: 'tim-mcgraw' })).toEqual(['Sarah', 'McGraw'])
    expect(shortNames({ name: 'Mac Miller', slug: 'mac-miller' }, { name: 'You' })).toEqual(['Miller', 'You'])
  })
})

describe('friendName (saved charts)', () => {
  it('uses the first name, and keeps the shared-link placeholder whole', () => {
    expect(friendName('Alex Jones')).toBe('Alex')
    expect(friendName('Alex')).toBe('Alex')
    expect(friendName('this person')).toBe('this person')
    expect(friendName('My Chart')).toBe('My Chart')
  })
})
