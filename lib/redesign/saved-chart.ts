// SERVER ONLY. A saved personal chart: who may see it, and its page view. Shared by pages/birth-chart/[id].tsx and
// /api/card-texts/chart/<id> (page weight, 12/13), so the card texts a reader loads come from the same access check
// and the same build recipe as the page itself.
import { queryOne, parseJsonb } from '@/lib/db'
import { decryptBirthFields } from '@/lib/crypto'
import type { AuthUser } from '@/lib/auth'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import type { CelebView } from './celeb-view'
import { signLine } from './sign-line'

export const CHART_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface SavedChart {
  id: string; user_id: string; label: string; birth_date: string; birth_time: string | null; birth_city: string
  birth_lat: number; birth_lng: number; timezone: string; chart_data: unknown; is_public: boolean; is_primary: boolean
  subject_name: string | null
}

/** The chart if this reader may see it (its owner, or anyone while it is public); otherwise null. */
export async function loadSavedChart(id: string, user: AuthUser | null): Promise<{ chart: SavedChart; isOwner: boolean } | null> {
  if (!CHART_ID.test(id ?? '')) return null
  const row = await queryOne<SavedChart & { birth_time_enc: string | null; birth_city_enc: string | null; birth_lat_enc: string | null; birth_lng_enc: string | null }>(
    'SELECT id, user_id, label, birth_date, birth_time, birth_city, birth_lat, birth_lng, timezone, chart_data, is_public, is_primary, subject_name, birth_time_enc, birth_city_enc, birth_lat_enc, birth_lng_enc FROM birth_charts WHERE id = $1',
    [id]
  )
  if (!row) return null
  if (!row.is_public && (!user || user.id !== row.user_id)) return null
  // Prefer encrypted columns; fall back to plaintext during the dual-write window (migration 0013).
  const chart = { ...row, ...decryptBirthFields(row) } as SavedChart
  return { chart, isOwner: !!user && user.id === chart.user_id }
}

export const chartDataOf = (c: SavedChart) => parseJsonb<BirthChartData | null>(c.chart_data)

/** The page view. "Your" only for the owner's own chart; anyone else opening a shared link reads the third person. */
export async function savedChartView(c: SavedChart, chartData: BirthChartData, isOwner: boolean): Promise<CelebView> {
  const subjectName = c.subject_name || (isOwner ? null : 'this person')
  const { buildMineView } = await import('./mine-view')
  const view = await buildMineView({ chart: chartData, birthDate: c.birth_date, birthTime: c.birth_time ?? null, birthCity: c.birth_city ?? '', subjectName, lat: c.birth_lat, lng: c.birth_lng })
  // The Big Three lines are the only card text read outside a card. Fix them here, so the page can leave the card
  // bodies out of its data (lib/redesign/card-texts.ts) and still show them.
  view.said = { ...view.said }
  for (const b of view.bigThree) if (!view.said[b.card]) { const l = signLine(view, b.card, b.sign); if (l) view.said[b.card] = l }
  return view
}
