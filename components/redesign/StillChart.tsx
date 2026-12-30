import { chartBase, chartPicture, type Lit, type StillChart } from '@/lib/read-chart'
import { houseCoin, planet, row, signCoin } from '@/lib/blog/lesson-decor'
import { DISC, ELEMENT_OF, GROUP_COLOR } from '@/lib/redesign/astro'

// Small pictures for lessons 19 and 20: a chart with one part lit, a row of discs, and a row of tiles. Nothing moves.
export const ChartDefs = ({ chart }: { chart: StillChart }) => <div className="rcdefs" dangerouslySetInnerHTML={{ __html: chartBase(chart) }} />

export const ChartStill = ({ chart, lit }: { chart: StillChart; lit: Lit }) =>
  <figure className="rcpic rcalone" dangerouslySetInnerHTML={{ __html: chartPicture(chart, lit) }} />

/** Discs by name: "Sun", "Cancer", "10", or "Rising". */
export function Discs({ of }: { of: string[] }) {
  const one = (n: string) => /^\d+$/.test(n) ? houseCoin(Number(n)) : n in ELEMENT_OF ? signCoin(n) : planet(n.toUpperCase())
  return <span className="minis" aria-hidden="true" dangerouslySetInnerHTML={{ __html: of.map(one).join('') }} />
}

/** Tiles: a small label and an answer, colored as the planet or sign it names (lilac for anything else). */
export function StillTiles({ cells }: { cells: [string, string, string?][] }) {
  const color = (n: string) => DISC[n.toUpperCase()] ?? (n in ELEMENT_OF ? GROUP_COLOR[ELEMENT_OF[n]] : '#C3CBFF')
  return <div className="rctiles" dangerouslySetInnerHTML={{ __html: row(cells.map(([l, v, c]) => [l, v, color(c ?? v)])) }} />
}
