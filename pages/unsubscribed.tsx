import Head from 'next/head'
import AuthShell from '@/components/redesign/AuthShell'
import Link from 'next/link'
import { useRouter } from 'next/router'

export default function UnsubscribedPage() {
  const bad = useRouter().query.link === 'bad'
  return (
    <>
      <Head>
        <title>Unsubscribed | Birth Chart Library</title>
        <meta name="robots" content="noindex" />
      </Head>
      <AuthShell
        title={bad ? 'This link does not work' : 'You are unsubscribed'}
        sub={bad ? 'This unsubscribe link is old or incomplete. Use the Unsubscribe link at the bottom of your most recent email, or reply to that email and we will take you off the list.' : 'No more daily horoscope emails from us. You can sign up again any time.'}
        after={<p className="acts"><Link className="btn" href="/">Home</Link><Link className="tlink" href="/zodiac-signs">Read about the signs</Link></p>}
      />
    </>
  )
}
