import Icon from '@/components/Icon'
import type { IconName } from '@/lib/icons/paths'
import type { VBody, VAspect } from '@/lib/redesign/celeb-view'
import { dignityTag } from '@/lib/redesign/dignity-tag'
import { BODY_NAME, BODY_ICON, ELEMENT_OF, HOUSE_KEYS, bodySlug, signIcon, ordinal, degText, houseColor, DISC } from '@/lib/redesign/astro'
import { CardLink } from './cards'
import { Disc } from './Disc'

const TAGS: Record<string, string> = { rulership: 'At home', exaltation: 'Exalted', fall: 'Fall', detriment: 'Detriment' } // STYLE.md word list (owner 12/10)

// One planet: name (opens the planet card), sign + degree (sign card), house (house card).
export function PlanetRow({ b, exact }: { b: VBody; exact: boolean }) {
  // A planet at the edge of a sign says so (design review #8, 12/10; words to STYLE.md): "Leo 0°" alone
  // hides that it only just left Cancer.
  const edge = b.noDeg || b.alt ? '' : Math.floor(b.deg) === 0 ? `Just entered ${b.sign}` : Math.floor(b.deg) === 29 ? `Last degree of ${b.sign}` : ''
  const tag = [b.dignity && TAGS[b.dignity] ? dignityTag(b, TAGS) : '', b.retro && b.id !== 'NORTH_NODE' ? 'Retrograde' : '', edge].filter(Boolean).map((t, i) => i ? t.charAt(0).toLowerCase() + t.slice(1) : t).join(', ')
  return (
    <div className={`row${b.house ? '' : ' notime'}`}>
      <CardLink card={bodySlug(b.id)} className="pname">
        <span className="disc coin" style={{ ['--c' as string]: DISC[b.id] }}><Icon name={BODY_ICON[b.id]} size={20} /></span>
        <span><b>{BODY_NAME[b.id]}</b>{tag ? <span className="tag">{tag}</span> : null}</span>
      </CardLink>
      {b.alt ? (
        <CardLink card={bodySlug(b.id)} className="psign either">{b.alt.when === 'earlier' ? `${b.alt.sign} or ${b.sign}` : `${b.sign} or ${b.alt.sign}`}</CardLink>
      ) : (
        <CardLink card={b.sign.toLowerCase()} className={`psign${exact ? ' exact' : ''}`}>
          <span className={`el-${ELEMENT_OF[b.sign]}`}><Icon name={signIcon(b.sign)} size={16} /></span>
          <span className="sname">{b.sign}</span> {b.noDeg ? null : <span className="deg">{degText(b.deg, exact)}</span>}
        </CardLink>
      )}
      {b.house ? <CardLink card={`house-${b.house}`} className="phouse" label={`${ordinal(b.house)} house`}>{ordinal(b.house)}</CardLink> : null}
    </div>
  )
}

// One house: number, the sign on its cusp, what it covers, then what is inside it,
// each planet as its symbol and name (symbols alone are unreadable to most readers).
// repeats: the house before starts in the same sign (uneven houses; design review #3, 12/10).
export function HouseRow({ h, sign, cuspDeg, inside, exact, fortune, intercepted, repeats }: { h: number; sign: string; cuspDeg: number; inside: VBody[]; exact: boolean; fortune?: boolean; intercepted?: string[]; repeats?: boolean }) {
  // House card layout (owner 12/10, "what would a pro do"): the planets are the only color on the card,
  // as their own discs on the right, so busy houses stand out and empty ones stay quiet. Neutral house
  // number; keywords quieter; every card the same height. Phones: discs only (name read aloud), 3 + "+N".
  const items = [
    ...inside.map(b => ({ key: b.id, name: BODY_NAME[b.id], label: b.sign !== sign ? `${BODY_NAME[b.id]} in ${b.sign}` : BODY_NAME[b.id], disc: <Disc disc={{ color: DISC[b.id], icon: BODY_ICON[b.id] }} size={28} iconSize={16} />, other: b.sign !== sign ? b.sign : null })),
    ...(fortune ? [{ key: 'pof', name: 'Fortune', label: 'Part of Fortune', disc: <span className="disc pofd" aria-hidden="true">⊗</span>, other: null as string | null }] : []),
  ]
  return (
    <CardLink card={`house-${h}`} className="hrow hrow2">
      <span className="hnum">{h}</span>
      <span>
        <span className="hsign">
          <span className={`el-${ELEMENT_OF[sign]}`}><Icon name={signIcon(sign)} size={16} /></span>
          {sign}{exact ? <span className="deg"> {degText(cuspDeg, true)}</span> : null}
        </span>
        <span className="hkeys">{HOUSE_KEYS[h]}</span>
        {intercepted?.length ? <span className="hint">{intercepted.join(' and ')} {intercepted.length > 1 ? 'fit' : 'fits'} entirely inside this house</span> : null}
        {repeats ? <span className="hint">{sign} starts the {ordinal(h === 1 ? 12 : h - 1)} house too: with uneven houses, one sign can start two</span> : null}
      </span>
      <span className="hin">
        {items.map((it, i) => (
          <span key={it.key} className={`hin1${i >= 3 ? ' over' : ''}`} aria-label={it.label}>
            {it.disc}
            <span className="hinn" aria-hidden="true">{it.name}{it.other ? <span className={`hps el-${ELEMENT_OF[it.other]}`} title={it.other}><Icon name={signIcon(it.other)} size={12} /></span> : null}</span>
          </span>
        ))}
        {items.length > 3 ? <span className="hmore" aria-hidden="true">+{items.length - 3}</span> : null}
      </span>
      <span className="chev" aria-hidden="true">›</span>
    </CardLink>
  )
}

// `from`: when the list is filtered to one planet, word every row from that planet's side
// ("Moon square Saturn" even if the aspect is stored as Saturn-Moon). Same card either way.
export function AspectRow({ x, exact, from }: { x: VAspect; exact: boolean; from?: string }) {
  const orb = exact ? degText(x.orb, true) : `${x.orb.toFixed(1)}°`
  const [a, b] = from === x.b ? [x.b, x.a] : [x.a, x.b]
  return (
    <CardLink card={x.key} className="arow">
      {/* Planets as their colored discs, like the house cards (owner 12/10); the aspect glyph between. */}
      <span className="trio duo">
        <Disc disc={{ color: DISC[a], icon: BODY_ICON[a] }} size={26} iconSize={15} />
        <span className="asp"><Icon name={x.type as IconName} size={16} /></span>
        <Disc disc={{ color: DISC[b], icon: BODY_ICON[b] }} size={26} iconSize={15} />
      </span>
      <span className="aname">{BODY_NAME[a]} {x.type} {BODY_NAME[b]}</span>
      {x.loose ? null : <span className="deg">{orb}</span>}
    </CardLink>
  )
}
