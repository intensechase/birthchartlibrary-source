import Head from 'next/head'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { SaturnForm, SaturnResult } from '@/components/redesign/SaturnReturn'
import type { SaturnAnswer } from '@/lib/saturn-return'

// The Saturn return calculator for other people's sites (code on /embed). Nothing is sent anywhere: the dates are
// worked out in the reader's browser. Light unless the address says ?theme=dark.
export default function EmbedSaturnReturn() {
  const dark = useRouter().query.theme === 'dark'
  const [ans, setAns] = useState<{ a: SaturnAnswer; now: number } | null>(null)
  useEffect(() => { window.scrollTo(0, 0) }, [ans])
  return (
    <main className={`rdp srembed${dark ? '' : ' light'}`}>
      <Head>
        <title>Saturn return calculator</title>
        <meta name="robots" content="noindex" />
      </Head>
      <h1>When is your Saturn return?</h1>
      {ans ? (
        <>
          <SaturnResult a={ans.a} now={ans.now} widget />
          <a className="btn wide" href="https://birthchartlibrary.com/calculators/saturn-return?ref=widget" target="_blank" rel="noopener">What it means for you</a>
          <button type="button" className="srback" onClick={() => setAns(null)}>Try another date</button>
        </>
      ) : (
        <>
          <p className="srlead">It comes around 29, 58, and 88. Enter your birth date to see yours.</p>
          <SaturnForm widget onAnswer={(a, now) => setAns({ a, now })} />
        </>
      )}
      <p className="srby"><a href="https://birthchartlibrary.com/?ref=widget-footer" target="_blank" rel="noopener">Birth Chart Library</a></p>
    </main>
  )
}
