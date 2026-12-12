// One way to compare two charts, for every page that does it: the score, the list of
// contacts, the houses, and the signs that may be shown. With no birth time, only what
// held from midnight to midnight is stated (owner 2026-11-24), and the letter is a range.
import type { BirthChartData } from './calculate'
import { computeSynastryAspects, type RelationshipType } from './synastry'
import { computeHouseOverlays } from './overlays'
import { dayCharts, scoreSynastry } from './synastry-score'
import type { CompareTexts } from '@/lib/content/compare-texts'
import { daySpans, roughSpans, signAllDay, spansOf, type Span } from '@/lib/day-span'

export interface Side { chart: BirthChartData; timed: boolean; day?: BirthChartData[] }

// The chart through the birth day. Without a place, half a day's motion either side of noon.
export async function dayOf(chart: BirthChartData, date?: string | null, lat?: string | number | null, lng?: string | number | null): Promise<BirthChartData[]> {
  let spans: Record<string, Span> | null = null
  if (date && lat != null && lng != null) {
    try { spans = await daySpans(date, Number(lat), Number(lng)) } catch { /* rough spans below */ }
  }
  return dayCharts(chart, spans ?? roughSpans(chart.planets))
}

export interface ShownSigns { sun: string | null; moon: string | null; rising: string | null }

function shownSigns(s: Side): ShownSigns {
  const sign = (id: string) => s.chart.planets.find(p => p.planet === id)?.sign ?? null
  if (s.timed) return { sun: sign('SUN'), moon: sign('MOON'), rising: s.chart.ascendantSign || null }
  if (!s.day?.length) return { sun: sign('SUN'), moon: null, rising: null }
  const spans = spansOf(s.day[0].planets, s.day[s.day.length - 1].planets)
  return { sun: signAllDay(spans.SUN), moon: signAllDay(spans.MOON), rising: null }
}

// texts: await compareTexts() (lib/content/compare-texts.ts), once per page or request.
export function comparePair(texts: CompareTexts, a: Side, b: Side, type: RelationshipType = 'romantic') {
  const day = { ...(!a.timed && a.day ? { dayA: a.day } : {}), ...(!b.timed && b.day ? { dayB: b.day } : {}) }
  const times = { timeKnownA: a.timed, timeKnownB: b.timed }
  return {
    aspects: computeSynastryAspects(texts, a.chart, b.chart, type, day),
    score: scoreSynastry(a.chart, b.chart, { relationshipType: type, ...times, ...day }),
    overlays: computeHouseOverlays(texts, a.chart, b.chart, times),
    signsA: shownSigns(a),
    signsB: shownSigns(b),
  }
}
