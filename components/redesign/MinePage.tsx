import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import type { CelebView } from '@/lib/redesign/celeb-view'
import { track } from '@/lib/track'
import CelebPage from './CelebPage'

// A visitor's chart in the celebrity layout (stage 'mine'). What sits under the
// Big Three and after the chart depends on who is looking: a guest who has not saved it yet, the owner
// (private or public, share), or someone opening a shared link.
export interface MineChart {
  view: CelebView
  birthDate: string
  birthTime: string | null
  birthCity: string
  subjectName: string | null
}

export function titleOf(subjectName: string | null) {
  if (!subjectName) return { title: 'Your birth chart', whose: 'your' }
  const p = subjectName.endsWith('s') ? `${subjectName}’` : `${subjectName}’s`
  return { title: `${p} birth chart`, whose: p }
}

export default function MinePage({ chart, top, line, mid, foot, plain, heading, cardTexts }: { chart: MineChart; cardTexts?: string | null; top?: ReactNode; line?: ReactNode; mid?: ReactNode; foot?: ReactNode; plain?: boolean; heading?: { title: string; whose: string } }) {
  const t = heading ?? titleOf(chart.subjectName)
  return (
    <main className="rdp">
      <CelebPage
        view={chart.view}
        celeb={{ name: chart.subjectName ?? 'You', slug: 'your-chart', birth_date: chart.birthDate, birth_time: chart.birthTime, birth_city: chart.birthCity, image_proxy: null, photo_credit: null, category: null }}
        bio=""
        bornSameDay={[]}
        chartTwins={[]}
        couplePairs={[]}
        personal={{ ...t, top, line, mid, foot, plain }}
        cardTexts={cardTexts}
      />
    </main>
  )
}

// To the comparison tool. Top = under the Big Three (owner 12/27: it was only at the very end, after the whole reading).
// Without a chartId (a guest), the tool finds the chart kept on this device.
export function CompareLink({ chartId, own, place }: { chartId?: string; own?: boolean; place: 'mine-top' | 'mine-bottom' }) {
  return (
    <Link className={place === 'mine-top' ? 'btn ghost' : 'btn'} href={`/calculators/synastry${chartId ? `?chart=${chartId}` : ''}`} onClick={() => track('compare_clicked', place)}>
      {own ? 'Compare with a friend or celebrity' : 'Compare charts'}
    </Link>
  )
}

// Made without an account: how long it lasts here, and how to keep it.
export function KeptLine({ until, isForSelf, account, inTab, onSave, onRemove }: { until: number | null; isForSelf: boolean; account: boolean; inTab: boolean; onSave: () => void; onRemove: () => void }) {
  const day = until ? new Date(until).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : null
  const keep = account ? 'Save it to your account to keep it.' : isForSelf ? 'Save it free to keep it longer, share it, or open it on another device.' : 'Save it free to keep it.'
  return (
    <div className="mbar">
      <div>
        <b>{day ? `Kept on this device until ${day}.` : inTab ? 'Here until you close this tab.' : 'This chart is not saved yet.'}</b>
        <span>{keep}</span>
      </div>
      <div className="acts">
        <button type="button" className="btn" onClick={onSave}>Save this chart</button>
        {day ? <button type="button" className="tlink" onClick={onRemove}>Remove</button> : null}
      </div>
    </div>
  )
}

// A shared link, opened by someone else: under the Big Three (site review #6, 12/26) and again at the end.
export function SharedBar({ place }: { place: 'top' | 'end' }) {
  return (
    <div className="mbar">
      <div><b>A chart someone shared with you.</b><span>Yours is free, read the same way.</span></div>
      <Link className="btn" href={place === 'top' ? '/birth-chart?ref=shared-chart-top' : '/birth-chart?ref=shared-chart'}>Make my chart</Link>
    </div>
  )
}

// The reading lives on this page now (12/8): the button jumps to "What stands out", so it says so (review 12/9).
const readLabel = (_own?: boolean, _subject?: string | null) => 'See what stands out'

// Owner, under the Big Three: the reading, then who can see this chart
// (decision 19: the switch sits up here, says what a link shows, and public
// charts are noindex, so a link is the only way in).
export function OwnerLine({ chartId, own, subject, privacy }: { chartId: string; own: boolean; subject?: string | null; privacy: Omit<PrivacyProps, 'chartId' | 'own'> }) {
  return (
    <>
      <div className="mbtns">
        <a className="btn" href="#stands-out">{readLabel(own, subject)}</a>
        <CompareLink chartId={chartId} own={own} place="mine-top" />
        <Link className="tlink" href={`/birth-chart/${chartId}/edit`}>Edit birth details</Link>
      </div>
      <OwnerPrivacy chartId={chartId} own={own} {...privacy} />
    </>
  )
}

interface PrivacyProps { chartId: string; own: boolean; isPublic: boolean; timed: boolean; shareText: string; ogUrl: (sq: boolean) => string; fileBase: string }

// Private by default. Public = anyone with the link; then Copy link (#11),
// Share, and the two share images.
function OwnerPrivacy({ chartId, own, isPublic: start, timed, shareText, ogUrl, fileBase }: PrivacyProps) {
  const [isPublic, setIsPublic] = useState(start)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const url = `https://birthchartlibrary.com/birth-chart/${chartId}`
  const toggle = async () => {
    setBusy(true)
    const res = await fetch(`/api/birth-chart/${chartId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_public: !isPublic }) })
    if (res.ok) setIsPublic(!isPublic)
    setBusy(false)
  }
  const copy = () => { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) }
  const share = async () => {
    if (navigator.share) await navigator.share({ title: own ? 'My birth chart' : 'A birth chart', text: shareText, url }).catch(() => {})
    else copy()
  }
  const download = async (sq: boolean) => {
    const blob = await (await fetch(ogUrl(sq))).blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${fileBase}${sq ? '-square' : ''}.png`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const shows = timed ? 'the birth date, time and city' : 'the birth date and city'
  return (
    <div className="mbar owner privacy">
      <div aria-live="polite">
        <b>{isPublic ? 'Public: anyone with the link' : 'Private: only you'}</b>
        <span>{isPublic ? `A link shows ${shows}. Search engines don't list it.` : `Make it public to share a link. A link shows ${shows}.`}</span>
      </div>
      <button type="button" className="toggle" aria-pressed={isPublic} disabled={busy} onClick={toggle}>
        {isPublic ? 'Public' : 'Private'} <span className="knob" aria-hidden="true" />
      </button>
      {isPublic ? (
        <div className="shares">
          <button type="button" className="btn" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
          <button type="button" className="btn ghost" onClick={share}>Share</button>
          <button type="button" className="btn ghost" onClick={() => download(true)}>Square image</button>
          <button type="button" className="btn ghost" onClick={() => download(false)}>Wide image</button>
        </div>
      ) : null}
    </div>
  )
}

// Owner, after the chart: where to go next.
export function OwnerFoot({ chartId, own }: { chartId: string; own?: boolean }) {
  return (
    <div className="mbar next">
      <CompareLink chartId={chartId} own={own} place="mine-bottom" />
      <Link className="btn ghost" href="/birth-chart?for=someone">Make another chart</Link>
      <Link className="tlink" href="/account">All your charts</Link>
    </div>
  )
}
