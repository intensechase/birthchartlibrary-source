import Head from 'next/head'
import Link from 'next/link'
import { useState } from 'react'
import type { GetServerSideProps } from 'next'
import AuthShell from '@/components/redesign/AuthShell'

// Reached from the guest unsubscribe link (api/guest-unsubscribe). With a token it asks
// first and the button does the unsubscribe, so opening the link alone changes nothing.
// Read on the server so the page never flashes the wrong title.
type Props = { bad: boolean; token: string }
export const getServerSideProps: GetServerSideProps<Props> = async ({ query }) => ({
  props: { bad: query.link === 'bad', token: typeof query.token === 'string' ? query.token.slice(0, 64) : '' },
})

export default function UnsubscribedPage({ bad, token }: Props) {
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'error'>(token ? 'ask' : 'done')
  async function stop() {
    setState('busy')
    try {
      const res = await fetch(`/api/guest-unsubscribe?token=${encodeURIComponent(token)}`, { method: 'POST' })
      setState(res.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }
  const asking = !bad && state !== 'done'
  const title = bad ? 'This link does not work' : asking ? 'Stop the daily horoscope email?' : 'You are unsubscribed'
  const sub = bad
    ? 'This unsubscribe link is old or incomplete. Use the Unsubscribe link at the bottom of your most recent email.'
    : asking
      ? 'One click and the daily emails stop. Nothing else changes.'
      : 'No more daily horoscope emails from us. You can sign up again any time.'
  return (
    <>
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <AuthShell
        title={title}
        sub={sub}
        after={asking ? (
          <>
            <p className="acts"><button type="button" className="btn" disabled={state === 'busy'} onClick={stop}>Stop the emails</button></p>
            {state === 'error' ? <p className="err" role="alert">That did not work. Please try again in a minute.</p> : null}
          </>
        ) : <p className="acts"><Link className="btn" href="/">Home</Link><Link className="tlink" href="/zodiac-signs">Read about the signs</Link></p>}
      />
    </>
  )
}
