import Icon from '@/components/Icon'
import type { VChip } from '@/lib/redesign/celeb-view'
import { CardLink } from './cards'

// Small round chip inside a card: Ruler, Rules, an aspect, a planet in a sign.
export default function Chip({ chip }: { chip: VChip }) {
  // A toned chip that names a card (the element chips on the balance card) still opens it and shows its count (12/20:
  // Water and Air were bare labels there, so the lead and the missing element's readings were unreachable).
  if (chip.tone === 'dominant' || chip.tone === 'lacking') return chip.card
    ? <CardLink card={chip.card} className={`rchip pill ${chip.tone}`}>{chip.small ? <small>{chip.small}</small> : null}{chip.label}</CardLink>
    : <span className={`pill ${chip.tone}`}>{chip.label}</span>
  const inner = (
    <>
      {chip.small && !chip.icons?.length ? <small>{chip.small}</small> : null}
      {chip.icons?.map((n, i) => (
        <span key={i} className={i === 0 && chip.icons!.length > 1 ? 'asp' : undefined}><Icon name={n} size={16} /></span>
      ))}
      {chip.label}
      {chip.small && chip.icons?.length ? <small>{chip.small}</small> : null}
    </>
  )
  if (chip.compact) {
    const tight = <>{chip.icons?.map((n, i) => <span key={i} className={i === 0 ? 'asp' : undefined}><Icon name={n} size={16} /></span>)}{chip.small ? <small>{chip.small}</small> : null}</>
    return chip.card
      ? <CardLink card={chip.card} className="rchip compact" label={chip.label}><span title={chip.label} style={{ display: 'contents' }}>{tight}</span></CardLink>
      : <span className="rchip compact" title={chip.label} aria-label={chip.label}>{tight}</span>
  }
  return chip.card ? <CardLink card={chip.card} className="rchip">{inner}</CardLink> : <span className="rchip">{inner}</span>
}
