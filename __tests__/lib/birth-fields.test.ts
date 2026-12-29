// Saved charts keep birth details encrypted only (12/29): an unknown time stays unknown, and nothing reads a plain copy.
import crypto from 'crypto'
import DIED from '@/data/died.json'
import { hasDied } from '@/lib/died'

describe('decryptBirthFields', () => {
  const old = process.env.PII_ENCRYPTION_KEY
  beforeAll(() => { process.env.PII_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64') })
  afterAll(() => { if (old === undefined) delete process.env.PII_ENCRYPTION_KEY; else process.env.PII_ENCRYPTION_KEY = old })
  it('round trip, unknown time, and no fallback to a plain value', async () => {
    const { encryptField, encryptNumeric, decryptBirthFields } = await import('@/lib/crypto')
    const row = { birth_time_enc: null, birth_time: '09:00', birth_city_enc: encryptField('Boise'), birth_lat_enc: encryptNumeric(43.6), birth_lng_enc: encryptNumeric(-116.2) }
    expect(decryptBirthFields(row)).toEqual({ birth_time: null, birth_city: 'Boise', birth_lat: 43.6, birth_lng: -116.2 })
  })
})

describe('people who have died', () => {
  it('real dates, none in the future', () => {
    const today = new Date().toISOString().slice(0, 10)
    for (const d of Object.values(DIED.died)) { expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(d <= today).toBe(true) }
  })
  it('looks up by slug', () => {
    expect(hasDied('prince')).toBe(true)
    expect(hasDied('taylor-swift')).toBe(false)
    expect(hasDied('constructor')).toBe(false)
  })
})
