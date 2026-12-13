// Where an ad may appear: after the answer, never inside a card, never above the
// Big Three (build list). BCL runs AdSense auto ads with no slot ids: on the live
// site this renders NOTHING, so Google's auto ads choose their own spots and are not
// held to these markers (TODO: AdSense approval day). On the preview it is a
// labelled outline so the owner can see the planned placement.
const PREVIEW = (process.env.NEXT_PUBLIC_APP_URL ?? '').includes('preview.')

export default function AdSlot({ label = 'Ad', off, tall }: { label?: string; off?: boolean; tall?: boolean }) {
  if (off) return null
  if (PREVIEW) return <div className={`ad mark${tall ? ' tall' : ''}`} aria-hidden="true">{label}</div>
  return null
}
