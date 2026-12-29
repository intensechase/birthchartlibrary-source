// SERVER ONLY. The celebrity page's chart views (main birth + any alternate accounts), shared by the page's
// getStaticProps and /api/card-texts/<slug> so the texts a card loads always come from the same build recipe.
// Moved unchanged from pages/celebrity-birth-charts/[slug].tsx on 12/11.
import { parseJsonb } from '@/lib/db'
import type { BirthChartData } from '@/lib/swisseph/calculate'
import { getBirthTimeSource } from '@/lib/birth-time-source'
import { hasDied } from '@/lib/died'
import { readAltBirths } from '@/lib/redesign/alt-births'
import type { CelebView } from '@/lib/redesign/celeb-view'
import type { CelebBirths } from '@/components/redesign/CelebPage'

export interface CelebForViews {
  name: string; slug: string; birth_date: string; birth_time: string | null; birth_city: string
  birth_name: string | null; birth_lat: number | string | null; birth_lng: number | string | null; metadata: unknown
}

export async function buildCelebPageViews(celeb: CelebForViews, chartData: BirthChartData): Promise<{ view: CelebView; births: CelebBirths | null }> {
  // Dynamic import keeps the builder (and the interpretation library it reads) out of the bundle.
  const { buildCelebView } = await import('@/lib/redesign/celeb-view')
  const meta = (() => { try { return parseJsonb<Record<string, unknown> | null>(celeb.metadata) ?? {} } catch { return {} } })()
  const view = await buildCelebView({
    name: celeb.name, slug: celeb.slug, birthDate: String(celeb.birth_date), birthTime: celeb.birth_time,
    birthCity: celeb.birth_city, birthName: celeb.birth_name, chart: chartData,
    tierSource: getBirthTimeSource(celeb.birth_time, celeb.metadata),
    frontPageSkip: meta.front_page_skip === true, died: hasDied(celeb.slug),
    lat: celeb.birth_lat == null ? null : Number(celeb.birth_lat), lng: celeb.birth_lng == null ? null : Number(celeb.birth_lng),
  })
  // Other accounts of the birth: same place, their own date and time.
  let births: CelebBirths | null = null
  const ab = readAltBirths(meta)
  if (ab && celeb.birth_lat != null && celeb.birth_lng != null) {
    const lat = Number(celeb.birth_lat), lng = Number(celeb.birth_lng)
    const { buildChart } = await import('@/lib/swisseph/buildChart')
    const alts: CelebBirths['alts'] = []
    for (const a of ab.alts) {
      try {
        const { chartData: altChart } = await buildChart(a.date, a.time, lat, lng)
        const altView = await buildCelebView({
          name: celeb.name, slug: celeb.slug, birthDate: a.date, birthTime: a.time,
          birthCity: celeb.birth_city, birthName: celeb.birth_name, chart: altChart,
          tierSource: null, frontPageSkip: meta.front_page_skip === true, died: hasDied(celeb.slug), lat, lng,
        })
        alts.push({ ...a, view: altView })
      } catch (err) {
        console.error('[celeb] alt birth chart failed', celeb.slug, a.key, err)
      }
    }
    if (alts.length) births = { mainLabel: ab.mainLabel, alts }
  }
  return { view, births }
}
