import { checkText, pagesFor, usedOn, saveText, newWordProblems, wordWarnings, readEditFields } from '@/lib/content/write'
import { queryOne } from '@/lib/db'

jest.mock('@/lib/db', () => ({ queryOne: jest.fn() }))
jest.mock('@sentry/nextjs', () => ({ captureException: jest.fn() }))
const mockOne = queryOne as jest.Mock

describe('write door: checkText (STYLE rule from lib/style-marks.ts)', () => {
  it('passes plain text', () => {
    expect(checkText({ title: 'Sun in Leo', description: 'A warm, steady light.\n\nThey like to be seen.' })).toEqual([])
  })
  it('blocks an empty text', () => {
    expect(checkText({ description: '   ' })).toEqual(['Text: empty'])
  })
  it('blocks dashes in a title', () => {
    expect(checkText({ title: 'Sun in Leo — the king', description: 'Fine.' })[0]).toMatch(/^Title:/)
  })
  it('blocks dashes as a habit in the text', () => {
    expect(checkText({ description: 'One — two — three — four.' })[0]).toMatch(/habit/)
  })
  it('counts spaced hyphens as dashes (owner 12/9): the test that got through', () => {
    expect(checkText({ description: 'As much as they fear. - test - test - test' })[0]).toMatch(/habit/)
    expect(checkText({ title: 'Sun in Leo - the king', description: 'Fine.' })[0]).toMatch(/^Title:/)
  })
  it('leaves real hyphens and list bullets alone', () => {
    expect(checkText({ title: 'A well-known actor', description: 'A four-year gap, 1994-95.\n- a list item\n- another' })).toEqual([])
  })
  it('allows a number range with an en dash', () => {
    expect(checkText({ description: 'Born 1994–95.' })).toEqual([])
  })
  it('blocks marks in a keyword', () => {
    expect(checkText({ description: 'Fine.', keywords: ['pride', 'warmth…'] })).toEqual(['Keyword "warmth…": no ellipses or dashes'])
  })
})

describe('write door: pagesFor', () => {
  const k = (type: string, planet: string | null, sign: string | null, house: number | null) => ({ type, planet, sign, house })
  it('maps a sign text to its placement page and the two hubs that show its opening', () => {
    expect(pagesFor(k('planet_sign', 'NORTH_NODE', 'Leo', null))).toEqual(['/interpretations/north-node-in-leo', '/zodiac-signs/leo', '/astrology-planets/north-node'])
  })
  it('maps a house text to its placement page and the two hubs', () => {
    expect(pagesFor(k('planet_house', 'SUN', null, 10))).toEqual(['/interpretations/sun-in-house-10', '/astrology-houses/10', '/astrology-planets/sun'])
  })
  it('maps aspect rows to the aspect page', () => {
    expect(pagesFor({ ...k('aspect_type', null, null, null), aspect_type: 'trine' })).toEqual(['/astrology-aspects/trine'])
    expect(pagesFor({ ...k('aspect_pair', 'SUN', null, null), aspect_type: 'square' })).toEqual(['/astrology-aspects/square'])
  })
  it('says where a row shows when no static page does', () => {
    expect(usedOn(k('house_sign', null, 'Leo', 10))).toEqual({ pages: [], elsewhere: [expect.stringMatching(/^Readers.*own charts/)] })
    expect(usedOn(k('transit', 'SUN', null, null)).elsewhere[0]).toMatch(/^Not shown on any page/)
  })
  it('maps a combined text to the sign page and the house page', () => {
    expect(pagesFor(k('combined', 'MARS', 'Aries', 1))).toEqual(['/interpretations/mars-in-aries', '/interpretations/mars-in-house-1'])
  })
  it('maps hub texts to their hub page (12/11); nothing for types no page reads', () => {
    expect(pagesFor(k('sign_info', null, 'Leo', null))).toEqual(['/zodiac-signs/leo'])
    expect(pagesFor(k('planet_info', 'NORTH_NODE', null, null))).toEqual(['/astrology-planets/north-node'])
    expect(pagesFor({ ...k('house_info', null, null, 4), field: 'inDepth' })).toEqual(['/astrology-houses/4'])
    expect(usedOn({ ...k('house_info', null, null, 4), field: 'emptyHouse' }).elsewhere[0]).toMatch(/empty house/)
    expect(usedOn({ ...k('house_info', null, null, 4), field: 'inDepth' }).elsewhere).toEqual([])
    expect(pagesFor(k('transit', 'SUN', null, null))).toEqual([])
  })

  it('maps compatibility texts to the pages that show them (12/11)', () => {
    const pair = { ...k('sign_compatibility', null, 'Aries', null), pair_sign: 'Leo' }
    expect(pagesFor(pair)).toEqual(['/compatibility/aries-and-leo', '/compatibility/aries', '/compatibility/leo'])
    expect(pagesFor({ ...pair, field: 'tip' })).toEqual(['/compatibility/aries-and-leo'])
    expect(pagesFor({ ...k('sign_compatibility', null, 'Leo', null), pair_sign: 'Leo' })).toEqual(['/compatibility/leo-and-leo', '/compatibility/leo'])
    // Fire+Air: 3 fire signs x 3 air signs = 9 pair pages; Cardinal+Cardinal: 4 same-sign + 6 = 10
    const fa = pagesFor({ ...k('element', null, 'Fire', null), pair_sign: 'Air' })
    expect(fa).toHaveLength(9)
    expect(fa).toContain('/compatibility/aries-and-gemini')
    expect(pagesFor({ ...k('modality', null, 'Cardinal', null), pair_sign: 'Cardinal', field: 'tension' })).toHaveLength(10)
    expect(usedOn(k('element', null, 'Fire', null)).elsewhere[0]).toMatch(/^Not shown/) // the old single-element row
  })
})

describe('write door: saveText guards', () => {
  const row = { id: 'x', type: 'planet_sign', planet: 'SUN', sign: 'Leo', house: null, updated_at: '2026-12-09 10:00:00+00' }
  beforeEach(() => mockOne.mockReset())

  it('404 when the row does not exist', async () => {
    mockOne.mockResolvedValueOnce(null)
    expect(await saveText('x', { description: 'Fine.' }, null)).toMatchObject({ ok: false, status: 404 })
  })
  it('409 when the row changed since it was loaded (no write)', async () => {
    mockOne.mockResolvedValueOnce(row)
    expect(await saveText('x', { description: 'Fine.' }, '2026-12-08 09:00:00+00')).toMatchObject({ ok: false, status: 409 })
    expect(mockOne).toHaveBeenCalledTimes(1)
  })
  it('422 on a STYLE problem (no write)', async () => {
    mockOne.mockResolvedValueOnce(row)
    expect(await saveText('x', { description: 'a — b — c — d' }, row.updated_at)).toMatchObject({ ok: false, status: 422 })
    expect(mockOne).toHaveBeenCalledTimes(1)
  })
  it('writes only text columns and returns the pages when the text changed', async () => {
    mockOne.mockResolvedValueOnce(row).mockResolvedValueOnce({ updated_at: '2026-12-09 11:00:00+00' })
    const r = await saveText('x', { description: ' New text. ', title: 'Sun in Leo' }, row.updated_at)
    expect(r).toEqual({ ok: true, changed: true, paths: ['/interpretations/sun-in-leo', '/zodiac-signs/leo', '/astrology-planets/sun'], updatedAt: '2026-12-09 11:00:00+00' })
    const [sql, vals] = mockOne.mock.calls[1]
    expect(sql).toMatch(/^UPDATE interpretations SET description = \$1, title = \$2 WHERE id = \$3/)
    expect(sql).not.toMatch(/type|planet|sign|house/)
    expect(vals).toEqual(['New text.', 'Sun in Leo', 'x'])
  })
  it('reports unchanged (no pages to refresh) when the trigger saw no difference', async () => {
    mockOne.mockResolvedValueOnce(row).mockResolvedValueOnce({ updated_at: row.updated_at })
    expect(await saveText('x', { description: 'Same.' }, row.updated_at)).toMatchObject({ ok: true, changed: false, paths: [] })
  })
})

describe('write door: word checks block only what an edit adds', () => {
  const old = { description: 'Their 4th house is the childhood home.', you_text: 'You build a home.' }
  it('lets a typo fix through on a text that already trips a check', () => {
    expect(newWordProblems(old, { description: 'Their 4th house is the childhood home!' })).toEqual([])
  })
  it('blocks a check the edit adds, naming the box', () => {
    expect(newWordProblems(old, { you_text: 'You build a home. It is your destiny.' })).toEqual(['You text: fate word'])
    expect(newWordProblems({}, { hook: 'I think so.' })).toEqual(['Hook: "I"'])
  })
  it('refuses the save itself when an edit adds a fate word', async () => {
    mockOne.mockReset().mockResolvedValueOnce({ id: 'a', type: 'planet_sign', planet: 'SUN', sign: 'Leo', house: null,
      description: 'A warm light.', you_text: null, hook: null, updated_at: 't0' })
    const r = await saveText('a', { description: 'A warm light. Their fate is fame.' }, 't0')
    expect(r).toEqual({ ok: false, status: 422, problems: ['Text: fate word'] })
    expect(mockOne).toHaveBeenCalledTimes(1) // no UPDATE ran
  })
  it('warns (never blocks) with the box name; third person only for the library text', () => {
    expect(wordWarnings({ description: 'You will shine.', you_text: 'You will shine.' }))
      .toEqual(expect.arrayContaining(['Text: "you": the library is third person (a rare "you see" aside is fine)', 'You text: "will"/"eventually": check it is not a prediction']))
    expect(wordWarnings({ you_text: 'You shine.' })).toEqual([])
  })
})

describe('editor body: readEditFields', () => {
  it('takes any subset of the five text fields', () => {
    expect(readEditFields({ fields: { you_text: 'Hi.' } })).toEqual({ you_text: 'Hi.' })
    expect(readEditFields({ fields: { title: null, keywords: [' a ', '', 'b'] } })).toEqual({ title: null, keywords: ['a', 'b'] })
  })
  it('refuses empty, unknown or mistyped fields', () => {
    expect(readEditFields({})).toBe('No fields sent')
    expect(readEditFields({ fields: {} })).toBe('No fields sent')
    expect(readEditFields({ fields: { planet: 'SUN' } })).toBe('Unknown field: planet')
    expect(readEditFields({ fields: { hook: 3 } })).toBe('hook must be text')
    expect(readEditFields({ fields: { keywords: 'a, b' } })).toBe('keywords must be a list')
  })
})
