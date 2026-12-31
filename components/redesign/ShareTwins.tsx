import { useEffect, useMemo, useState } from 'react'
import { pickTwinsCard, type TwinsMatch } from '@/lib/share/twins-card'
import { track } from '@/lib/track'
import { matchPath } from '@/lib/match-list'

// "Share your twins" under the Celebrity twins results (owner 12/1, plan
// docs/2026-12-01-TWINS-SHARE-CARD-PLAN.md). The picture is drawn in the browser from the
// results on screen. It is drawn as soon as results show, not on the tap: iPhone Safari only
// opens the share sheet when share() runs straight from the tap, with no waiting in between.
const SITE = 'https://birthchartlibrary.com'
const FILE = 'my-celebrity-twins.png'

// Signs come in as plain strings so a re-render with equal values doesn't redraw the picture.
export default function ShareTwins({ sun, moon, rising, results }: { sun: string; moon: string; rising?: string; results: TwinsMatch[] }) {
  const card = useMemo(() => pickTwinsCard({ sun, moon, rising: rising || undefined }, results), [sun, moon, rising, results])
  const [file, setFile] = useState<File | null>(null)
  const [copied, setCopied] = useState(false)
  const link = SITE + matchPath({ sun, moon, rising }) // opens on these same results

  useEffect(() => {
    setFile(null)
    if (!card) return
    let live = true
    import('@/lib/share/draw-twins-card')
      .then(({ drawTwinsCard }) => drawTwinsCard(card))
      .then(blob => { if (live) setFile(new File([blob], FILE, { type: 'image/png' })) })
      .catch(() => {})
    return () => { live = false }
  }, [card])

  if (!card) return null

  // Save image always downloads. (Chrome on Windows also has navigator.share, which opens the Windows
  // share panel rather than saving, so a computer needs its own button: owner test 12/1.)
  const save = () => {
    if (!file) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file); a.download = FILE; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    track('share_card', 'downloaded')
  }
  const nav = typeof navigator === 'undefined' ? null : (navigator as Navigator & { canShare?: (d: ShareData) => boolean })
  const canShare = !!file && !!nav?.share && !!nav.canShare?.({ files: [file] })
  const share = () => {
    if (!file || !nav) return
    // Closing the share sheet is AbortError: leave it. Any other failure saves the picture instead.
    nav.share({ files: [file], text: `${card.lead} ${card.top}`, url: link })
      .then(() => track('share_card', 'shared'))
      .catch((e: unknown) => { if ((e as { name?: string })?.name !== 'AbortError') save() })
  }
  const copy = () => {
    navigator.clipboard?.writeText(link).then(() => { setCopied(true); track('share_card', 'link_copied'); setTimeout(() => setCopied(false), 2000) }).catch(() => {})
  }

  return (
    <div className="mbtns">
      {canShare ? <button type="button" className="btn" onClick={share}>Share your twins</button> : null}
      <button type="button" className={canShare ? 'btn ghost' : 'btn'} onClick={save} disabled={!file}>{file ? 'Save image' : 'Making your picture…'}</button>
      <button type="button" className="btn ghost" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
    </div>
  )
}
