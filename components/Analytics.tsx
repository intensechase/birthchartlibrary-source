import { useEffect, useState } from 'react'
import Script from 'next/script'
import { COOKIE_CHOICE_EVENT, GA_ID, cookiesDeclined } from '@/lib/cookie-choice'
import { countFrom, countReturn } from '@/lib/been-here'

// Google Analytics, unless the reader chose Decline in the cookie notice.
export default function Analytics() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const read = () => setOn(!cookiesDeclined())
    read()
    window.addEventListener(COOKIE_CHOICE_EVENT, read)
    return () => window.removeEventListener(COOKIE_CHOICE_EVENT, read)
  }, [])
  useEffect(() => { countReturn(); countFrom() }, [])
  if (!on) return null
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        // Owner's own browsers: marked at sign in (lib/own-visits.ts), or open any page with ?internal=on once (?internal=off to undo).
        // Kept in localStorage and sent as traffic_type=internal, which the GA4
        // "Internal Traffic" data filter drops. See C:/Projects/ANALYTICS-SETUP.md.
        var bclInternal = false;
        try {
          var u = new URL(location.href), sw = u.searchParams.get('internal');
          if (sw === 'on') { localStorage.setItem('bcl_internal', '1'); document.cookie = 'bcl_uncounted=1;path=/;max-age=34560000;samesite=lax;secure'; }
          if (sw === 'off') { localStorage.removeItem('bcl_internal'); document.cookie = 'bcl_uncounted=;path=/;max-age=0'; }
          if (sw !== null) { u.searchParams.delete('internal'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
          bclInternal = localStorage.getItem('bcl_internal') === '1' || /(^|; )bcl_uncounted=1/.test(document.cookie);
        } catch (e) {}
        // Only the real site counts; local dev and preview builds stay out.
        if (location.hostname === 'birthchartlibrary.com') gtag('config', '${GA_ID}', bclInternal ? { traffic_type: 'internal' } : {});`}
      </Script>
    </>
  )
}
