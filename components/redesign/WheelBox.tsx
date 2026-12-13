import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { ChartWheelProps } from './ChartWheel'
import { track } from '@/lib/track'
import HouseSwitch, { type HouseChoice } from './HouseSwitch'

// The chart wheel sits in a closed section under the sky dome (DR-12, docs/site/2026-12-10-chart-wheel-plan.md). The wheel
// code is its own chunk, fetched the first time the section opens, so pages that never open it pay nothing for it. Counted once per
// page view (wheel_open), so closing and reopening is still one reader. "Open full size" shows the chart sheet (owner 12/13):
// the big wheel with the positions, one printed page; #chart-wheel in the address opens it straight away, for sending.
const ChartWheel = dynamic(() => import('./ChartWheel'), { ssr: false, loading: () => <p className="wheelnote">Drawing the wheel&hellip;</p> })
const ChartSheet = dynamic(() => import('./ChartSheet'), { ssr: false })
const HASH = '#chart-wheel'

export interface WheelBoxProps extends ChartWheelProps {
  title: string
  when?: string | null
  place?: string | null
  houses?: HouseChoice
}

export default function WheelBox({ title, when, place, houses, ...props }: WheelBoxProps) {
  const [opened, setOpened] = useState(false)
  const [sheet, setSheet] = useState(false)
  const box = useRef<HTMLDetailsElement>(null)

  const openSheet = useCallback((how: 'tap' | 'link') => {
    setOpened(true)
    if (box.current) box.current.open = true
    setSheet(true)
    track('wheel_sheet')
    if (how === 'tap') history.replaceState(null, '', HASH)
  }, [])
  const closeSheet = useCallback(() => {
    setSheet(false)
    if (location.hash === HASH) history.replaceState(null, '', location.pathname + location.search)
  }, [])

  useEffect(() => {
    if (location.hash === HASH) openSheet('link')
    const onHash = () => { if (location.hash === HASH) openSheet('link') } // a #chart-wheel link tapped on the page itself
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [openSheet])

  return (
    <details ref={box} className="wheelbox" onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open && !opened) { setOpened(true); track('wheel_open') } }}>
      <summary>Chart wheel</summary>
      {opened ? <>
        <ChartWheel {...props} />
        {houses ? <HouseSwitch houses={houses} /> : null}
        <p className="wheelfull"><button type="button" className="tlink" onClick={() => openSheet('tap')}>Open full size</button> <span>to print it or send it</span></p>
      </> : null}
      {sheet ? <ChartSheet {...props} title={title} when={when} place={place} houses={houses} onClose={closeSheet} /> : null}
    </details>
  )
}
