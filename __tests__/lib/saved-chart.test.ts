// Who may see a saved chart (lib/redesign/saved-chart.ts). The page and /api/card-texts/chart/<id> both use this, so a
// private chart's card texts must never reach anyone but its owner.
jest.mock('@/lib/db', () => ({ queryOne: jest.fn(), parseJsonb: (v: unknown) => v }))
jest.mock('@/lib/crypto', () => ({ decryptBirthFields: () => ({}) }))
import { queryOne } from '@/lib/db'
import { loadSavedChart } from '@/lib/redesign/saved-chart'

const ID = '7cd9a501-0000-4000-8000-000000000000'
const row = (is_public: boolean) => ({ id: ID, user_id: 'owner', is_public, label: 'x', chart_data: {} })
const as = (id: string) => ({ id } as never)

describe('loadSavedChart', () => {
  beforeEach(() => (queryOne as jest.Mock).mockReset())
  it('private: owner only', async () => {
    (queryOne as jest.Mock).mockResolvedValue(row(false))
    expect((await loadSavedChart(ID, as('owner')))?.isOwner).toBe(true)
    expect(await loadSavedChart(ID, as('someone-else'))).toBeNull()
    expect(await loadSavedChart(ID, null)).toBeNull()
  })
  it('public: anyone, but only the owner is the owner', async () => {
    (queryOne as jest.Mock).mockResolvedValue(row(true))
    expect((await loadSavedChart(ID, null))?.isOwner).toBe(false)
    expect((await loadSavedChart(ID, as('someone-else')))?.isOwner).toBe(false)
    expect((await loadSavedChart(ID, as('owner')))?.isOwner).toBe(true)
  })
  it('not a chart id, or no such chart: null without guessing', async () => {
    expect(await loadSavedChart('../etc', as('owner'))).toBeNull()
    expect(queryOne).not.toHaveBeenCalled();
    (queryOne as jest.Mock).mockResolvedValue(null)
    expect(await loadSavedChart(ID, as('owner'))).toBeNull()
  })
})
