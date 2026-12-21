import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { TextPage } from '@/components/redesign/Learn'

// Landing page for "Stop these emails" in the account daily horoscope email.
// The button POSTs to /api/email-off; opening the link alone changes nothing.
export default function EmailOffPage() {
  const { query, isReady } = useRouter()
  const u = typeof query.u === 'string' ? query.u : ''
  const s = typeof query.s === 'string' ? query.s : ''
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')

  async function stop() {
    setState('busy')
    try {
      const res = await fetch(`/api/email-off?u=${encodeURIComponent(u)}&s=${encodeURIComponent(s)}`, { method: 'POST' })
      setState(res.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }

  const title = state === 'done' ? 'The daily emails are off' : 'Stop the daily horoscope email?'
  return (
    <>
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <TextPage title={title} art={false}>
        {!isReady ? null : !u || !s ? (
          <p>This link is old or incomplete. You can turn the daily email off in your <Link href="/account">account settings</Link>, or use the link at the bottom of your most recent email.</p>
        ) : state === 'done' ? (
          <p>No more daily horoscope emails. Your chart and your horoscope page stay as they are, and you can turn the email back on in your <Link href="/account">account settings</Link>.</p>
        ) : (
          <>
            <p>Your account stays, and so does your horoscope page. Only the daily email stops.</p>
            <p className="btnrow"><button type="button" className="btn" disabled={state === 'busy' || !u || !s} onClick={stop}>Stop the emails</button></p>
            {state === 'error' ? <p className="err" role="alert">That did not work. The link may be broken; you can also turn the email off in your <Link href="/account">account settings</Link>.</p> : null}
          </>
        )}
      </TextPage>
    </>
  )
}
