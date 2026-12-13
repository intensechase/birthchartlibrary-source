import { useEffect, useState } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import { useRouter } from 'next/router'
import AuthShell from '@/components/redesign/AuthShell'
import { plainError } from '@/lib/plain-error'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // The sign-in page links here with the email it was given, so the reader doesn't type it twice.
  useEffect(() => {
    const q = router.query.email
    if (typeof q === 'string' && q && !email) setEmail(q)
  }, [router.query.email]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(plainError(res.status, data.error))
      setLoading(false)
      return
    }

    setSent(true)
    setLoading(false)
  }

  if (sent) {
    return (
      <>
        <Head>
          <title>Check your inbox | Birth Chart Library</title>
          <meta name="robots" content="noindex" />
        </Head>
        <AuthShell
          title="Check your inbox"
          sub={<>We sent an email to <b>{email}</b>. It usually arrives within a minute or two; look in spam too. If no account uses this address, the email says so.</>}
          after={<>
            <p>Wrong address? <button type="button" className="tlink" onClick={() => setSent(false)}>Try a different email</button></p>
            <p><Link className="tlink" href="/login">Back to sign in</Link></p>
          </>}
        />
      </>
    )
  }

  return (
    <>
      <Head>
        <title>Reset Password | Birth Chart Library</title>
        <meta name="description" content="Reset your Birth Chart Library password. Enter your email to receive a reset link." />
        <meta name="robots" content="noindex" />
      </Head>
      <AuthShell title="Reset your password" sub="Enter your email and we will send you a link to choose a new one." after={<p>Remembered it? <Link className="tlink" href="/login">Sign in</Link></p>}>
        <form className="mform" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email</span>
            <input type="email" required autoComplete="email" autoCapitalize="none" autoCorrect="off" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          {error ? <p className="err" role="alert">{error}</p> : null}
          <button type="submit" className="btn wide" disabled={loading}>{loading ? 'Sending…' : 'Send the link'}</button>
        </form>
      </AuthShell>
    </>
  )
}
