import { useEffect } from 'react'
import type { AppProps } from 'next/app'
import Head from 'next/head'
import { OG_HOME } from '@/lib/share/og-url'
import { useRouter } from 'next/router'
import { Figtree, Outfit } from 'next/font/google'
import Analytics from '@/components/Analytics'
import Clarity from '@/components/Clarity'
import CookieConsent from '@/components/CookieConsent'
import { useKeepPlace } from '@/lib/use-keep-place'
import { putBackEarlyTyping } from '@/lib/early-typing'
import { ThemeProvider } from '@/lib/theme'
import '@/styles/globals.css'
import '@/styles/redesign.css'
import SiteHeader from '@/components/redesign/SiteHeader'
import SiteFooter from '@/components/redesign/SiteFooter'

// The site's two fonts (owner chose both 11/20). NOT preloaded (owner 12/10 "try
// it"): on Slow 4G a preload splits the bandwidth with the one render-blocking CSS
// file; live test = ~0.3 s later first text. Without it the text shows in the size-
// matched fallback for a moment, then swaps. Bricolage (old display font, 77 KB,
// unused since the redesign) dropped 12/10. Trace: docs/site/2026-12-09-design-review.md #2.
// Reading text.
const bodyFont = Figtree({ subsets: ['latin'], variable: '--font-body', preload: false })
// Headings, and the old .font-display class (globals.css re-points it).
const headingFont = Outfit({ subsets: ['latin'], variable: '--font-heading', preload: false })

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter()
  useKeepPlace(router)
  // A beat later: some forms redraw once as they wake up.
  useEffect(() => { const t = setTimeout(putBackEarlyTyping, 0); return () => clearTimeout(t) }, [])
  const canonicalPath = router.asPath.split('?')[0].split('#')[0]
  const canonicalUrl = `https://birthchartlibrary.com${canonicalPath === '/' ? '' : canonicalPath}`

  return (
    <ThemeProvider>
    <div className={`fontroot ${bodyFont.variable} ${headingFont.variable}`}>
      <Head>
        <link rel="canonical" href={canonicalUrl} key="canonical" />
        {/* Brand icons (public/brand, scripts/build-brand.ts). */}
        <link rel="icon" href="/brand/favicon.ico" sizes="any" />
        <link rel="icon" href="/brand/favicon.svg" type="image/svg+xml" />
        {/* Google's search result icon wants a multiple of 48px; the .ico is 16/32 only. */}
        <link rel="icon" href="/brand/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
        <link rel="manifest" href="/brand/manifest.json" />
        <meta name="theme-color" content="#0F1328" />
        <link rel="alternate" type="application/rss+xml" href="/feed.xml" />
        <meta name="twitter:card" content="summary_large_image" key="twitter:card" />
        <meta name="twitter:site" content="@BirthChartLibr" key="twitter:site" />
        <meta property="og:site_name" content="Birth Chart Library" key="og:site_name" />
        {/* Pages with a card of their own replace this (same key). */}
        <meta property="og:image" key="og:image" content={OG_HOME} />
      </Head>
      <Analytics />
      <Clarity />
      {!router.pathname.startsWith('/embed') && (
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-slate-800 focus:text-white focus:rounded-lg focus:text-sm focus:font-medium">
          Skip to main content
        </a>
      )}
      {!router.pathname.startsWith('/embed') && <SiteHeader ownChart={pageProps?.own === true} />}
      <div className="flex-1" id="main-content">
        <Component {...pageProps} />
      </div>
      {!router.pathname.startsWith('/embed') && <SiteFooter />}
      {!router.pathname.startsWith('/embed') && <CookieConsent />}
    </div>
    </ThemeProvider>
  )
}
