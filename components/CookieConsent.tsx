'use client'

import { useState, useEffect } from 'react'
import { safeLocalGet } from '@/lib/safe-storage'
import { COOKIE_CHOICE_KEY, setCookieChoice } from '@/lib/cookie-choice'

export default function CookieConsent() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const consent = safeLocalGet(COOKIE_CHOICE_KEY)
    if (!consent) setVisible(true)
  }, [])

  function accept() {
    setCookieChoice('accepted')
    setVisible(false)
  }

  function decline() {
    setCookieChoice('declined')
    setVisible(false)
  }

  if (!visible) return null

  // A small panel at the bottom, same night colors as the page.
  return (
    <div className="rdp rdp-cookie" role="region" aria-label="Cookie choice">
      <div className="in">
        <p><span className="long">We use cookies for analytics and for the ads that keep this site free.</span><span className="short">Cookies for analytics and ads.</span> <a href="/privacy">Privacy policy</a></p>
        <div className="btns">
          <button onClick={decline} className="ghost">Decline</button>
          <button onClick={accept} className="btn">Accept</button>
        </div>
      </div>
    </div>
  )
}
