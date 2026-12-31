import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import ChartWheel, { type ChartWheelProps } from './ChartWheel'
import HouseSwitch, { type HouseChoice } from './HouseSwitch'
import { BODY_NAME, SIGN_NAMES, ordinal } from '@/lib/redesign/astro'
import { degMin } from '@/lib/redesign/wheel-layout'
import { track } from '@/lib/track'

// The chart sheet (owner 12/13): the wheel at full size with the positions beside it, built to print on one
// landscape page and to be sent as a link (#chart-wheel opens it). It covers the chart page instead of replacing
// it, so celebrity, personal and guest charts all get it from data the page already has. The header shows only
// what the page's own header shows (title, date line, city), so a personal chart's sheet reveals nothing new.
export interface ChartSheetProps extends ChartWheelProps {
  title: string
  when?: string | null
  place?: string | null
  houses?: HouseChoice
  onClose: () => void
}

const NO_RETRO = new Set(['NORTH_NODE', 'SOUTH_NODE', 'LILITH', 'FORTUNE'])
const signOf = (lon: number) => SIGN_NAMES[Math.floor((((lon % 360) + 360) % 360) / 30)]
const dm = (lon: number) => { const { deg, min } = degMin(lon); return `${deg}°${String(min).padStart(2, '0')}′` }

export default function ChartSheet({ title, when, place, houses, onClose, ...wheel }: ChartSheetProps) {
  const headId = useId()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    document.body.classList.add('sheet-open')
    closeRef.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('sheet-open')
      window.removeEventListener('keydown', onKey)
      back?.focus?.()
    }
  }, [onClose])

  // Keep Tab inside the sheet while it is open (it is a modal dialog).
  const trap = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button, [href], [tabindex="0"]')).filter(el => el.offsetParent !== null)
    if (!items.length) return
    const first = items[0], last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  const rows = [
    ...wheel.bodies.map(b => ({ key: b.id, name: BODY_NAME[b.id] ?? b.id, sign: signOf(b.lon), pos: dm(b.lon), house: b.house, retro: b.retro && !NO_RETRO.has(b.id) })),
    { key: 'ASC', name: 'Rising (AC)', sign: signOf(wheel.asc), pos: dm(wheel.asc), house: null, retro: false },
    { key: 'MC', name: 'Midheaven (MC)', sign: signOf(wheel.mc), pos: dm(wheel.mc), house: null, retro: false },
  ]

  // The sheet sits on the body, outside .fontroot, so it takes the site's font classes along (it fell back to Arial, found 12/31).
  const fonts = document.querySelector('.fontroot')?.className ?? ''

  return createPortal(
    <div className={`${fonts} rdp csheet`} role="dialog" aria-modal="true" aria-labelledby={headId} onKeyDown={trap}>
      <div className="csbar">
        <div className="cshead">
          <h2 id={headId}>{title}</h2>
          {when || place ? <p>{[when, place].filter(Boolean).join(' · ')}</p> : null}
        </div>
        <div className="csacts">
          {houses ? <HouseSwitch houses={houses} /> : null}
          <button type="button" className="csbtn" onClick={() => { track('wheel_print'); window.print() }}>Print</button>
          <button type="button" className="csbtn csclose" ref={closeRef} onClick={onClose}>Close</button>
        </div>
      </div>
      <div className="csbody">
        <div className="cswheel"><ChartWheel {...wheel} inline /></div>
        <table className="cstable">
          <caption>Positions · {wheel.system}</caption>
          <thead><tr><th scope="col">Point</th><th scope="col">Sign</th><th scope="col">Degree</th><th scope="col">House</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.key}>
                <th scope="row">{r.name}</th>
                <td>{r.sign}</td>
                <td>{r.pos}{r.retro ? <abbr className="csr" title="retrograde"> R</abbr> : null}</td>
                <td>{r.house ? ordinal(r.house) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>,
    document.body,
  )
}
