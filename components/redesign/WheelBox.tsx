import { useState } from 'react'
import dynamic from 'next/dynamic'
import type { ChartWheelProps } from './ChartWheel'
import { track } from '@/lib/track'

// The closed "Chart wheel" section under the sky dome (DR-12, owner 12/10: the dome stays the main picture). The wheel's
// code is its own chunk, fetched the first time the section opens, so pages that never open it pay nothing for it. Counted once per
// page view (wheel_open), so closing and reopening is still one reader.
const ChartWheel = dynamic(() => import('./ChartWheel'), { ssr: false, loading: () => <p className="wheelnote">Drawing the wheel&hellip;</p> })

export default function WheelBox(props: ChartWheelProps) {
  const [opened, setOpened] = useState(false)
  return (
    <details className="wheelbox" onToggle={e => { if ((e.currentTarget as HTMLDetailsElement).open && !opened) { setOpened(true); track('wheel_open') } }}>
      <summary>Chart wheel</summary>
      {opened ? <ChartWheel {...props} /> : null}
    </details>
  )
}
