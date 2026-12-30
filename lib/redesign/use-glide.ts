import { useCallback, useEffect, useRef, useState } from 'react'

/** A number that slides to where it's sent in 0.65 seconds, or jumps there when "reduce motion" is on. */
export function useGlide(first: number): [number, (to: number) => void, (to: number) => void] {
  const [v, setV] = useState(first), now = useRef(first), raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const show = useCallback((x: number) => { now.current = x; setV(x) }, [])
  const jump = useCallback((x: number) => { cancelAnimationFrame(raf.current); show(x) }, [show])
  const glide = useCallback((to: number) => {
    cancelAnimationFrame(raf.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(to); return }
    const from = now.current, t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 650))
      show(k === 1 ? to : from + (to - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
  }, [show])
  return [v, glide, jump]
}
