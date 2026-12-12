import { useEffect, useRef, useState, type ReactNode } from 'react'

// A one-line row of buttons that scrolls sideways on a phone. When more buttons sit past the
// right edge, the edge fades so the reader can see the row keeps going (review 12/9: 7 of 11
// aspect filters started off-screen with nothing to say so). No fade once the end is reached,
// or when everything fits.
export default function ScrollRow({ className, label, children }: { className: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
    check()
    el.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => { el.removeEventListener('scroll', check); window.removeEventListener('resize', check) }
  }, [])
  return (
    <div ref={ref} className={`${className}${more ? ' more' : ''}`} role="group" aria-label={label}>
      {children}
    </div>
  )
}
