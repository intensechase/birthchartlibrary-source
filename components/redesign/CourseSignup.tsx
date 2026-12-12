'use client'

import { useEffect, useState } from 'react'
import { Turnstile } from '@marsidev/react-turnstile'
import { plainError } from '@/lib/plain-error'

// "Get the lessons by email" box: on /start and at the end of every lesson.
// The Turnstile check loads only once someone starts typing, so lesson pages
// don't pull in Cloudflare's script for every reader. After a signup the box
// hides on this browser (localStorage), so lesson pages stop asking.
const KEY = 'bcl-course'

export default function CourseSignup({ total, where }: { total: number; where: 'start' | 'lesson' }) {
  const [hidden, setHidden] = useState(false)
  const [email, setEmail] = useState('')
  const [armed, setArmed] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    try { if (localStorage.getItem(KEY)) setHidden(true) } catch { /* private mode */ }
  }, [])

  if (hidden && where === 'lesson') return null

  async function go(e: React.FormEvent) {
    e.preventDefault()
    if (!token || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/course/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstileToken: token }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) setError(plainError(res.status, data.error))
      else {
        setDone(true)
        try { localStorage.setItem(KEY, 'pending') } catch { /* private mode */ }
      }
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <section className="course" aria-live="polite">
        <h2>Check your inbox</h2>
        <p>We sent a link to {email}. Click it to start, and lesson 1 comes right away. Nothing is sent until you do.</p>
      </section>
    )
  }

  if (hidden) {
    return <p className="course note">You signed up for the lessons by email in this browser. Lost the confirm email? Sign up again on the <a href="/course">course page</a>.</p>
  }

  return (
    <section className="course" aria-label="The lessons by email">
      <h2>{where === 'start' ? 'Or get the path by email' : 'Get the next lesson by email'}</h2>
      <p>All {total} lessons in order, two a week: a short note and a link to the lesson. Free, and one click stops it.</p>
      <form onSubmit={go}>
        <input
          type="email" required maxLength={254} placeholder="Your email" aria-label="Your email"
          autoComplete="email" autoCapitalize="none" autoCorrect="off" inputMode="email"
          value={email} onChange={e => { setEmail(e.target.value); setArmed(true) }} onFocus={() => setArmed(true)}
        />
        <button type="submit" className="btn" disabled={busy || !token || !email}>{busy ? 'Sending' : 'Send me the lessons'}</button>
        {armed ? <div className="ts"><Turnstile siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!} onSuccess={setToken} options={{ theme: 'dark', size: 'flexible' }} /></div> : null}
      </form>
      {error ? <p className="err" role="alert">{error}</p> : null}
    </section>
  )
}
