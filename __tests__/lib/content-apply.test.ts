import { writeTexts, writeRows } from '@/lib/content/apply'
import { query, queryOne } from '@/lib/db'

jest.mock('@/lib/db', () => ({ query: jest.fn(), queryOne: jest.fn() }))
jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }))
const mockQ = query as jest.Mock, mockOne = queryOne as jest.Mock
const item = (sign: string, description: string) => ({ type: 'combined', planet: 'MARS', sign, house: 1, description, label: `${sign}_H1` })

describe('write door, script side: writeTexts', () => {
  beforeEach(() => { mockQ.mockReset(); mockOne.mockReset() })

  it('writes NOTHING when any one text fails the STYLE check (all or nothing)', async () => {
    mockQ.mockResolvedValue([{ id: 'a', updated_at: 't0' }])
    const r = await writeTexts([item('Aries', 'Fine text.'), item('Taurus', 'Bad - one - two - three.')])
    expect(r.written).toBe(0)
    expect(r.failures[0]).toMatch(/^Taurus_H1: Text: .*habit/)
    expect(mockOne).not.toHaveBeenCalled() // saveText never ran
  })
  it('writes NOTHING when a key has no row (rows are never created here)', async () => {
    mockQ.mockResolvedValueOnce([{ id: 'a', updated_at: 't0' }]).mockResolvedValueOnce([])
    const r = await writeTexts([item('Aries', 'Fine.'), item('Taurus', 'Fine.')])
    expect(r.failures).toEqual(['Taurus_H1: 0 database rows (want 1)'])
    expect(mockOne).not.toHaveBeenCalled()
  })
  it('saves each text through saveText and collects the pages to refresh', async () => {
    mockQ.mockResolvedValue([{ id: 'a', updated_at: 't0' }])
    mockOne.mockImplementation(async (sql: string) => sql.startsWith('SELECT')
      ? { id: 'a', type: 'combined', planet: 'MARS', sign: sql ? 'Aries' : '', house: 1, updated_at: 't0' }
      : { updated_at: 't1' })
    const r = await writeTexts([item('Aries', 'New text.')])
    expect(r).toEqual({ written: 1, unchanged: 0, failures: [], paths: ['/interpretations/mars-in-aries', '/interpretations/mars-in-house-1'] })
  })
})

describe('write door, any row: writeRows', () => {
  beforeEach(() => { mockQ.mockReset(); mockOne.mockReset() })
  const pair = { type: 'aspect_pair', planet: 'SUN', aspect_planet: 'MOON', aspect_type: 'trine' }

  it('finds a row by all 8 key columns, missing ones as NULL', async () => {
    mockQ.mockResolvedValue([])
    await writeRows([{ key: pair, fields: { you_text: 'Fine.' }, label: 'p' }])
    expect(mockQ.mock.calls[0][1]).toEqual(['aspect_pair', 'SUN', null, null, 'MOON', 'trine', null, null])
    expect(mockQ.mock.calls[0][0]).toMatch(/field IS NOT DISTINCT FROM \$8/)
  })
  it('refuses a batch that names the same row twice, or an edit with no field', async () => {
    mockQ.mockResolvedValue([{ id: 'a', updated_at: 't0' }])
    const r = await writeRows([
      { key: pair, fields: { you_text: 'One.' }, label: 'first' },
      { key: pair, fields: { hook: 'Two.' }, label: 'second' },
      { key: { type: 'kite' }, fields: {}, label: 'empty' },
    ])
    expect(r.failures).toEqual(['second: the same row is named twice', 'empty: no text field to change'])
    expect(mockOne).not.toHaveBeenCalled()
  })
  it('checks and saves every field of an edit together (you_text + hook)', async () => {
    mockQ.mockResolvedValue([{ id: 'k', updated_at: 't0' }])
    const bad = await writeRows([{ key: { type: 'kite' }, fields: { you_text: 'Fine.', hook: 'Bad - one - two - three.' }, label: 'kite' }])
    expect(bad.failures[0]).toMatch(/^kite: Hook: /)
    mockOne.mockImplementation(async (sql: string) => sql.startsWith('SELECT')
      ? { id: 'k', type: 'kite', planet: null, sign: null, house: null, updated_at: 't0' } : { updated_at: 't1' })
    const ok = await writeRows([{ key: { type: 'kite' }, fields: { you_text: 'New.', hook: 'Short.' }, label: 'kite' }])
    expect(ok).toEqual({ written: 1, unchanged: 0, failures: [], paths: [] })
    const update = mockOne.mock.calls.find(c => String(c[0]).startsWith('UPDATE'))!
    expect(update[0]).toMatch(/you_text = \$1, hook = \$2/)
    expect(update[1]).toEqual(['New.', 'Short.', 'k'])
  })
})
