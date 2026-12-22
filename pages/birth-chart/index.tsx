import { useEffect, useState } from 'react'
import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { getUser, clearAuthCookie, COOKIE_NAME } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { decryptBirthFields } from '@/lib/crypto'
import MineForm, { type MineFormValues } from '@/components/redesign/MineForm'
import ChartTool from '@/components/redesign/ChartTool'
import SaveWaiting from '@/components/redesign/SaveWaiting'
import { KEPT_KEY, KEPT_UNTIL_KEY, PENDING_KEY, clearWaiting, waitingChart, type PendingChart } from '@/lib/kept-chart'
import { safeNext } from '@/lib/safe-next'
import { track } from '@/lib/track'
import { plainError } from '@/lib/plain-error'
import { ogTopic } from '@/lib/share/og-url'

interface Props {
  isLoggedIn: boolean
  hasMain: boolean
  // ?save=1 only: the main chart's own details, so the same chart is not offered twice.
  mainBirth: { date: string; time: string | null; lat: number | null; lng: number | null } | null
}

// Auth is no longer edge-gated for this route (see middleware.ts) — a
// visitor can compute and see a full chart with zero account. Signing up
// is the *save* step, not the entry fee. Logged-in users keep the
// original save-immediately-and-redirect behavior unchanged.
export const getServerSideProps: GetServerSideProps<Props> = async (context) => {
  const user = await getUser(context)
  if (!user) {
    // A token for a deleted account: clear it, or /login would keep sending
    // the reader back here.
    if (context.req.cookies[COOKIE_NAME]) clearAuthCookie(context.res)
    return { props: { isLoggedIn: false, hasMain: false, mainBirth: null } }
  }
  // "My chart" for everyone: the reader's chart when there is one, else the
  // form. These reach the form anyway: ?new=1 and ?for= (another chart),
  // ?save=1 (a chart made as a guest, waiting to be saved), ?welcome.
  const main = await queryOne<{ id: string; birth_date: string; birth_time: string | null; birth_time_enc: string | null; birth_lat: number | null; birth_lat_enc: string | null; birth_lng: number | null; birth_lng_enc: string | null }>('SELECT id, birth_date, birth_time, birth_time_enc, birth_lat, birth_lat_enc, birth_lng, birth_lng_enc FROM birth_charts WHERE user_id = $1 AND is_primary = true LIMIT 1', [user.id])
  const q = context.query
  if (main && !q.new && !q.for && !q.save && !q.welcome) {
    return { redirect: { destination: `/birth-chart/${main.id}`, permanent: false } }
  }
  let mainBirth: Props['mainBirth'] = null
  if (main && q.save) {
    const d = decryptBirthFields(main)
    const num = (v: unknown) => (v == null || !Number.isFinite(Number(v)) ? null : Number(v))
    mainBirth = { date: main.birth_date, time: d.birth_time?.slice(0, 5) ?? null, lat: num(d.birth_lat), lng: num(d.birth_lng) }
  }
  return { props: { isLoggedIn: true, hasMain: !!main, mainBirth } }
}

export default function ChartPage({ isLoggedIn, hasMain, mainBirth }: Props) {
  const router = useRouter()
  const { query } = router
  // A chart made before signing in, waiting for the account. Read after the
  // first render (the server cannot see it); ?save=1 shows nothing until then.
  const look = isLoggedIn && !query.new && !query.for && (!hasMain || !!query.save)
  const [pending, setPending] = useState<PendingChart | null | undefined>(undefined)
  useEffect(() => {
    if (!look) { setPending(null); return }
    const w = waitingChart()
    // Already in the account as the main chart (same moment, same place): nothing to ask.
    const near = (a: number | null | undefined, b: number) => a != null && Math.abs(a - b) < 0.1
    if (w?.isForSelf && mainBirth && mainBirth.date === w.birthDate && (mainBirth.time ?? '') === (w.birthTime || '') && near(mainBirth.lat, w.birthLat) && near(mainBirth.lng, w.birthLng)) {
      clearWaiting(w)
      window.location.replace(safeNext(query.next) ?? '/birth-chart')
      return
    }
    if (!w && query.save) { window.location.replace(safeNext(query.next) ?? (hasMain ? '/birth-chart' : '/birth-chart?new=1')); return }
    setPending(w)
  }, [look]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!isLoggedIn) return <MineGuest />
  if (look && pending) {
    return (
      <SaveWaiting pending={pending} hasMain={hasMain} next={safeNext(query.next)} onSkip={() => {
        // "Not now" drops the waiting save; a chart kept on the device stays its 7 days.
        try { sessionStorage.removeItem(PENDING_KEY) } catch { /* blocked */ }
        window.location.href = safeNext(query.next) ?? (hasMain ? '/birth-chart' : '/birth-chart?new=1')
      }} />
    )
  }
  if (look && pending === undefined && query.save) return <main className="rdp"><div className="wrap mine" aria-busy="true" /></main>
  return <MineAuthed hasMain={hasMain} />
}

// ---------------------------------------------------------------------
// Stage 'mine': the redesigned form and result. Same endpoints, same
// save-after-signup handoff; the result is read like a celebrity chart.
// ---------------------------------------------------------------------
const MINE_HEAD = (
  <Head>
    <title>Free Birth Chart: your sky at birth, read plainly | Birth Chart Library</title>
    <meta name="description" content="Make your birth chart free, no account needed. Your Sun, Moon and Rising, every planet and house, read the same way as every celebrity chart in the library." />
    {/* Share image (design review #22, 12/10). */}
    <meta property="og:title" content="Free Birth Chart: your sky at birth, read plainly" />
    <meta property="og:image" key="og:image" content={ogTopic('birth-chart')} />
    {/* Back with a chart on this device: hold the form back so it does not flash first. */}
    <script dangerouslySetInnerHTML={{ __html: `try{var k=+localStorage.getItem('${KEPT_UNTIL_KEY}');if(k>Date.now()&&localStorage.getItem('${KEPT_KEY}')&&!/[?&](new|for)=/.test(location.search)&&!/bcl_logged_in=/.test(document.cookie))document.documentElement.classList.add('kept-chart')}catch(e){}` }} />
  </Head>
)

function MineGuest() {
  return (
    <ChartTool head={MINE_HEAD} title="Your birth chart" sub="The sky at the moment you were born, read the same way as every chart in the library. Free, and no account needed." submitText="See my chart" submitTextOther="See their chart" saveRef="guest-chart" home />
  )
}

function MineAuthed({ hasMain }: { hasMain: boolean }) {
  async function submit(form: MineFormValues, isForSelf: boolean, turnstileToken: string): Promise<string | null> {
    const subjectName = isForSelf ? null : form.subjectName.trim()
    let data: { error?: string; chart?: { id: string } }
    try {
      const res = await fetch('/api/birth-chart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, birthTime: form.birthTime || null, turnstileToken, isForSelf, subjectName, label: isForSelf ? (hasMain ? 'Another chart for me' : 'My Chart') : subjectName }),
      })
      data = await res.json().catch(() => ({}))
      if (!res.ok) return plainError(res.status, data.error)
    } catch {
      return 'No connection. Check your internet and try again.'
    }
    track('chart_made', isForSelf ? 'self' : 'someone')
    if (!data.chart?.id) return 'The chart was saved, but opening it failed. Find it on your account page.'
    window.location.href = `/birth-chart/${data.chart.id}`
    return null
  }
  return (
    <>
      {MINE_HEAD}
      <div className="rdp">
        <MineForm title="Make a birth chart" sub="Yours, or someone else’s. It is saved to your account and private unless you share it." submitText="Make the chart" onSubmit={submit} hasMain={hasMain} />
      </div>
    </>
  )
}
