import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { COOKIE_CHOICE_EVENT, recordingsAccepted } from '@/lib/cookie-choice'
import { BIRTH_FIELD, pauseClarity, startClarity, stopClarity } from '@/lib/clarity'

// Starts and stops Microsoft Clarity. The rules are in lib/clarity.ts.
export default function Clarity() {
  const { events } = useRouter()
  useEffect(() => {
    const birth = (e: Event) => { if (e.target instanceof Element && e.target.matches(BIRTH_FIELD)) stopClarity() }
    const choice = () => { if (recordingsAccepted()) startClarity(); else stopClarity() }
    startClarity()
    events.on('routeChangeStart', pauseClarity)
    events.on('routeChangeComplete', startClarity)
    events.on('routeChangeError', startClarity)
    // Back and Forward change the address before the router says so.
    window.addEventListener('popstate', pauseClarity, true)
    window.addEventListener(COOKIE_CHOICE_EVENT, choice)
    for (const t of ['pointerdown', 'focusin', 'input']) document.addEventListener(t, birth, true)
    return () => {
      events.off('routeChangeStart', pauseClarity)
      events.off('routeChangeComplete', startClarity)
      events.off('routeChangeError', startClarity)
      window.removeEventListener('popstate', pauseClarity, true)
      window.removeEventListener(COOKIE_CHOICE_EVENT, choice)
      for (const t of ['pointerdown', 'focusin', 'input']) document.removeEventListener(t, birth, true)
    }
  }, [events])
  return null
}
