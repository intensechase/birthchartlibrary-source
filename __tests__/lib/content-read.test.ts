import { readings, forgetReadings } from '@/lib/content/read'
import { query } from '@/lib/db'

jest.mock('@/lib/db', () => ({ query: jest.fn(), queryOne: jest.fn() }))
const mockQ = query as jest.Mock
const row = (o: object) => ({ type: 'planet_sign', planet: null, sign: null, house: null, aspect_planet: null, aspect_type: null,
  pair_sign: null, field: null, title: null, description: null, you_text: null, hook: null, keywords: null, ...o })

describe('reader layer (lib/content/read.ts)', () => {
  beforeEach(() => { mockQ.mockReset(); forgetReadings() })

  it('finds a text by its key and gives "" when there is none (like the old code lookups)', async () => {
    mockQ.mockResolvedValue([row({ planet: 'SUN', sign: 'Leo', description: 'Sun text.' }), row({ type: 'planet_house', planet: 'SUN', house: 10, description: 'House text.' })])
    const s = await readings('planet_sign')
    expect(s.text({ planet: 'SUN', sign: 'Leo' })).toBe('Sun text.')
    expect(s.text({ planet: 'SUN', sign: 'Virgo' })).toBe('')
    expect(s.text({ planet: 'SUN', house: 10 })).toBe('House text.') // numbers and keys line up
  })
  it('loads each type once (one query), until forgotten', async () => {
    mockQ.mockResolvedValue([])
    await readings('planet_sign'); await readings('planet_sign')
    expect(mockQ).toHaveBeenCalledTimes(1)
    forgetReadings('planet_sign'); await readings('planet_sign')
    expect(mockQ).toHaveBeenCalledTimes(2)
  })
  it('never keeps a failed load: the next call tries the database again', async () => {
    mockQ.mockRejectedValueOnce(new Error('db down')).mockResolvedValue([])
    await expect(readings('planet_sign')).rejects.toThrow('db down')
    await expect(readings('planet_sign')).resolves.toBeTruthy()
  })
})
