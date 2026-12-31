import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { AdbCredit } from '@/components/AdbCredit'
import { ELEMENT_OF, signIcon } from '@/lib/redesign/astro'
import { Face } from './HomePage'
import AdSlot from './AdSlot'

// A library list (stage 'library'): one shelf (Musicians), one Sun sign (Virgo) or
// the rated birth times. Everyone on the list is in the HTML; the filter chips only
// hide cards, so a reader can narrow a long shelf without a page load and search
// engines still see every link.
export interface ListPerson {
  name: string
  slug: string
  sun: string | null
  small: string | null
  tags: string[]
  adb?: string | null
}
export interface ListGroup { id: string; title?: string; lede?: string; people: ListPerson[] }
export interface ListFilter { key: string; label: string; sign?: string }
export interface ListCrumb { label: string; href?: string }

export const cleanName = (n: string) => n.replace(/\s*\([^)]*\)/g, '').trim()

function PersonTile({ p }: { p: ListPerson }) {
  const name = cleanName(p.name)
  return (
    <>
      <Link href={`/celebrity-birth-charts/${p.slug}`}>
        <Face name={name} slug={p.slug} sign={p.sun ?? undefined} size={56} />
        <span><b>{name}</b>{p.small ? <small>{p.small}</small> : null}</span>
      </Link>
      {p.adb ? <AdbCredit url={p.adb} name={name} className="adbc" /> : null}
    </>
  )
}

export function SignIcon({ sign, size = 16 }: { sign: string; size?: number }) {
  return <span className={`el-${ELEMENT_OF[sign]}`}><Icon name={signIcon(sign)} size={size} /></span>
}

export default function ListPage({ crumbs, title, sub, extra, filterLabel, filters, groups, fold, below, after }: {
  crumbs: ListCrumb[]
  title: string
  sub: ReactNode
  extra?: ReactNode
  filterLabel?: string
  filters?: ListFilter[]
  groups: ListGroup[]
  fold?: number // show this many first, the rest behind a button (their links stay in the page)
  below?: ReactNode // straight after the list, before the ad
  after?: ReactNode
}) {
  const [pick, setPick] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const folded = !!fold && !open && !pick
  const all = groups.flatMap(g => g.people)
  const count = (k: string) => all.filter(p => p.tags.includes(k)).length
  const shown = (p: ListPerson) => !pick || p.tags.includes(pick)
  const chips = (filters ?? []).filter(f => count(f.key) > 0)

  return (
    <div className="wrap wide hm lib lst">
      <nav className="crumbs" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={c.label}>
            {i ? <span className="sep" aria-hidden="true">›</span> : null}
            {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </span>
        ))}
      </nav>
      <div className="open">
        <h1>{title}</h1>
        <p className="sub">{sub}</p>
        {extra}
      </div>

      {/* On a folded list the buttons wait for Show all: next to the box's own menus they read as filters for everyone. */}
      {chips.length > 1 && (!fold || open) ? (
        <div className="fchips" role="group" aria-label={filterLabel ?? 'Filter the list'}>
          <button type="button" aria-pressed={!pick} onClick={() => setPick(null)}>All <small>{all.length}</small></button>
          {chips.map(f => (
            <button key={f.key} type="button" aria-pressed={pick === f.key} onClick={() => setPick(pick === f.key ? null : f.key)}>
              {f.sign ? <SignIcon sign={f.sign} /> : null}{f.label} <small>{count(f.key)}</small>
            </button>
          ))}
        </div>
      ) : null}

      {groups.map(g => {
        const any = g.people.some(shown)
        return (
          <section key={g.id} id={g.id} className="band lgroup" hidden={!any} aria-labelledby={g.title ? `${g.id}-h` : undefined}>
            {g.title ? <h2 id={`${g.id}-h`}>{g.title}</h2> : null}
            {g.lede ? <p className="lede">{g.lede}</p> : null}
            <ul className="popgrid">
              {g.people.map((p, i) => <li key={p.slug} hidden={!shown(p) || (folded && i >= fold)}><PersonTile p={p} /></li>)}
            </ul>
            {folded && g.people.length > fold ? <button type="button" className="ask" onClick={() => setOpen(true)}>Show all {g.people.length} profiles</button> : null}
          </section>
        )
      })}

      {below}
      <AdSlot label="Ad 1: after the list" />
      {after}
    </div>
  )
}
