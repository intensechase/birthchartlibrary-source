import { useState } from 'react'

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const n = (x: number) => x.toLocaleString('en-US')

/** One bar a day, oldest first. Point, tap, or use the arrow keys to read a day; the same numbers are in the table on /admin/stats. */
export default function DayBars({ label, days }: { label: string; days: { day: string; n: number }[] }) {
  const [at, setAt] = useState<number | null>(null)
  if (days.length < 2) return null
  const max = Math.max(1, ...days.map(d => d.n)), last = days.length - 1, i = at ?? last
  const step = (by: number) => setAt(Math.min(last, Math.max(0, i + by)))
  return (
    <figure className="card">
      <figcaption className="flex items-baseline justify-between gap-4 mb-4">
        <span>{label}</span>
        <span aria-live="polite" className="text-sm text-right"><b className="tabular-nums">{n(days[i].n)}</b> <span className="text-slate-500">{i === last ? 'today so far' : day(days[i].day)}</span></span>
      </figcaption>
      <div role="group" tabIndex={0} aria-label={`${label}, one bar a day. Use the left and right arrow keys to read each day.`} className="flex items-end h-32 border-b border-slate-200"
        onPointerLeave={e => { if (e.pointerType === 'mouse') setAt(null) }}
        onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1) } else if (e.key === 'ArrowRight') { e.preventDefault(); step(1) } }}>
        {days.map((d, k) => (
          <div key={d.day} aria-hidden="true" className="flex-1 h-full flex items-end px-px" onPointerEnter={() => setAt(k)} onPointerDown={() => setAt(k)}>
            <div className="w-full mx-auto rounded-t" style={{ maxWidth: 22, height: `${(d.n / max) * 100}%`, minHeight: d.n ? 2 : 0, background: '#8E9BF5', opacity: k === i ? 1 : 0.6 }} />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex justify-between text-slate-500 text-xs mt-2"><span>{day(days[0].day)}</span><span>Busiest day: {n(max)}</span><span>Today</span></div>
    </figure>
  )
}
