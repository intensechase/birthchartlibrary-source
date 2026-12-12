import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { TextPage } from '@/components/redesign/Learn'
import CourseSignup from '@/components/redesign/CourseSignup'
import { LESSON_COUNT } from '@/lib/learn-path'
import { plainError } from '@/lib/plain-error'

// The learning path by email (lib/course.ts). Three states from the query:
//   ?confirm=<token>  button that starts the lessons (a POST, so link scanners can't)
//   ?stop=<token>     button that stops them (same reason)
//   nothing           what the course is, and the signup box
// Not in the sitemap and noindex: /start is the page for search.
export default function CoursePage() {
  const { query, isReady } = useRouter()
  const confirm = typeof query.confirm === 'string' ? query.confirm : null
  const stop = typeof query.stop === 'string' ? query.stop : null
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  async function post(url: string, token: string) {
    setState('busy')
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setMsg(plainError(res.status, data.error)); setState('error'); return }
      try {
        if (url.endsWith('confirm')) localStorage.setItem('bcl-course', 'on')
        else localStorage.removeItem('bcl-course')
      } catch { /* private mode */ }
      setState('done')
    } catch {
      setMsg('Something went wrong. Please try again.')
      setState('error')
    }
  }

  let title = 'The learning path by email'
  let body: React.ReactNode
  if (isReady && confirm) {
    title = state === 'done' ? 'You are in' : 'Start the lessons'
    body = state === 'done'
      ? <><p>Lesson 1 is on its way to your inbox. After that, a new lesson comes twice a week.</p><p>Can&apos;t wait? <Link href="/start#path">The whole path is on the Start page</Link>.</p></>
      : <><p>One click and lesson 1 comes right away, then two lessons a week.</p>
          <p className="btnrow"><button type="button" className="btn" disabled={state === 'busy'} onClick={() => post('/api/course/confirm', confirm)}>Start the lessons</button></p>
          {state === 'error' ? <p className="err" role="alert">{msg}</p> : null}</>
  } else if (isReady && stop) {
    title = state === 'done' ? 'The emails are stopped' : 'Stop the lesson emails?'
    body = state === 'done'
      ? <><p>No more lessons by email. The path is still on the <Link href="/start#path">Start page</Link>, and you can sign up again any time.</p></>
      : <><p>You will get no more lessons by email. Everything stays on the site.</p>
          <p className="btnrow"><button type="button" className="btn" disabled={state === 'busy'} onClick={() => post('/api/course/unsubscribe', stop)}>Stop the emails</button></p>
          {state === 'error' ? <p className="err" role="alert">{msg}</p> : null}</>
  } else if (!isReady) {
    body = null
  } else {
    body = <>
      <p>The {LESSON_COUNT} lessons of the <Link href="/start#path">learning path</Link>, in order, two a week. Each email is a short note on the lesson and a link to read it on the site. It starts with what a birth chart is and ends with timing and relationship charts, about six months in all.</p>
      <p>Free. Your address is used for these emails only, and every email has a one click way to stop. See the <Link href="/privacy">privacy policy</Link>.</p>
      <CourseSignup total={LESSON_COUNT} where="start" />
    </>
  }

  return (
    <>
      <Head>
        <title>{`${title} | Birth Chart Library`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <TextPage title={title} art={false}>{body}</TextPage>
    </>
  )
}
