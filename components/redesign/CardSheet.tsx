import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import type { CelebView, VCard, VPart } from '@/lib/redesign/celeb-view'
import { READING_ORDER, bodySlug, nextCard } from '@/lib/redesign/astro'
import { CardContext, CardLink, type CardApi } from './cards'
import { Disc, GroupMark } from './Disc'
import Chip from './Chip'
import ReadMore from './ReadMore'
import Paras from './Paras'
import DignityTable from './DignityTable'
import ZodiacRing from './ZodiacRing'
import Icon from '@/components/Icon'
import { ELEMENT_OF, GROUP_COLOR, houseDisc } from '@/lib/redesign/astro'
import { countEvent } from '@/lib/been-here'

// Middle ground (owner 11/21): every card's title and one line (the facts about
// this person, e.g. "Moon in Cancer") stay in the server HTML; the long body
// (general readings that repeat on thousands of pages and live on the library
// pages) renders only when the card is open. Shipping every body made ~88% of a
// celeb page's words shared text (Taylor Swift: 1,073 visible, 7,598 in cards).
// Opening a card is a shallow route change to ?card=key: the
// phone's Back closes it, a card's link can be shared, and the canonical tag
// (pages/_app.tsx strips the query) still points at the page.
const GROUP_MEMBERS: Record<string, string[]> = {
  Elements: ['fire', 'earth', 'air', 'water'], Modalities: ['cardinal', 'fixed', 'mutable'], Polarity: ['active', 'receptive'],
}

function Switcher({ card, view }: { card: VCard; view: CelebView }) {
  let keys: string[] = []
  if (card.switcher === 'planets') keys = READING_ORDER.filter(id => id !== 'MIDHEAVEN').map(bodySlug).filter(k => view.cards[k])
  else if (card.switcher === 'numbers') keys = view.numbers.map(n => n.key)
  else if (card.switcher) keys = GROUP_MEMBERS[card.switcher]
  if (keys.length < 2) return null
  return (
    <nav className="switch" aria-label="Switch card">
      {keys.map(k => {
        const c = view.cards[k]
        const isGroup = !!c.disc.mark
        return (
          <CardLink key={k} card={k} swap current={k === card.key} label={c.title} className={isGroup ? 'gsw' : undefined}>
            {isGroup
              ? <span className="disc" style={{ width: 34, height: 34, borderColor: GROUP_COLOR[c.disc.mark!] }}><GroupMark m={c.disc.mark!} size={18} color={GROUP_COLOR[c.disc.mark!]} /></span>
              : <Disc disc={c.disc} size={34} iconSize={20} />}
          </CardLink>
        )
      })}
    </nav>
  )
}

// Placement first (owner OK 12/7, Horos review item 13): the part about THIS chart
// ("Sun in Leo", "In Taylor's chart") leads; the general explainer ("What the Sun
// is", "What it is") moves to the end as a closed fold. Its text stays in the HTML.
// A card with nothing but explainers shows them open.
const isGeneral = (p: VPart) => /^What /.test(p.head) || /^The \w+ signs$/.test(p.head)

function PartHead({ p }: { p: VPart }) {
  return (
    <h3>
      {p.sign ? <span className={`el-${ELEMENT_OF[p.sign]}`}><Icon name={p.sign.toLowerCase() as never} size={20} /></span> : p.icon ? <Icon name={p.icon} size={20} /> : null}
      {p.head}
    </h3>
  )
}

function PartBody({ p, card }: { p: VPart; card: VCard }) {
  return (
    <>
      <ReadMore text={p.text} lead={p.whole ? Infinity : 40} />
      {p.dig && card.dignity ? <DignityTable cells={card.dignity.cells} /> : null}
      {p.more ? <Link className="go" href={p.more.href}>{p.more.label}</Link> : null}
    </>
  )
}

// Texts not here yet (celebrity pages load them on demand, lib/redesign/card-texts.ts): the card shows its chips and
// a one-line wait, or a retry when the request failed.
export interface TextsState { failed: boolean; retry: () => void }

// The end of a reading leads to the next one (site review #3, owner 12/26). Only on the open card, so the links aren't
// repeated in the page's HTML. It swaps, like the row on top: Back still closes the card.
function NextCard({ card, view }: { card: VCard; view: CelebView }) {
  const key = nextCard(card.key, k => !!view.cards[k])
  if (!key) return null
  const next = view.cards[key]
  return (
    <CardLink card={key} swap className="nextcard">
      <Disc disc={next.disc} size={34} iconSize={20} />
      <span>Next: {next.title}</span>
    </CardLink>
  )
}

function CardBody({ card, view, texts, open }: { card: VCard; view: CelebView; texts?: TextsState; open: boolean }) {
  const specific = card.parts.filter(p => !isGeneral(p))
  const general = specific.length ? card.parts.filter(isGeneral) : []
  const shown = specific.length ? specific : card.parts
  // Famous people who share the placement, with their photos (game plan 2a, 12/8): after the
  // readings, so they read straight through (owner review 12/9 item 3).
  const peopleBlock = card.people ? (
    <div className="part">
      <h3>{card.people.title}</h3>
      <div className="alsolist">
        {card.people.list.map(p => (
          <Link key={p.slug} className="rchip withface" href={`/celebrity-birth-charts/${p.slug}`}>
            <img src={`/api/img/${p.slug}`} alt="" width={28} height={28} loading="lazy" />{p.name}
          </Link>
        ))}
      </div>
    </div>
  ) : null
  return (
    <div className="sbody">
      {card.chips.length ? <div className="rulers">{card.chips.map((c, i) => <Chip key={i} chip={c} />)}</div> : null}
      {card.ring ? <ZodiacRing m={card.ring} bodies={view.bodies} asc={view.asc} /> : null}
      {view.lazyTexts ? (
        <div className="part" aria-live="polite">
          {texts?.failed
            ? <p>The reading didn&rsquo;t load. <button type="button" className="tlink retry" onClick={texts.retry}>Try again</button></p>
            : <p className="wait">Loading the reading&hellip;</p>}
        </div>
      ) : shown.map((p, i) => (
        <Fragment key={i}>
          <div className="part">
            {/* The first reading often repeats the card title ("Sun in Aries"): say it once (review 12/9). */}
            {i === 0 && p.head === card.title ? null : <PartHead p={p} />}
            <PartBody p={p} card={card} />
          </div>
        </Fragment>
      ))}
      {open && !view.lazyTexts ? <NextCard card={card} view={view} /> : null}
      {peopleBlock}
      {view.lazyTexts ? null : general.map((p, i) => (
        <details className="part gen" key={`g${i}`}>
          <summary><PartHead p={p} /></summary>
          <PartBody p={p} card={card} />
        </details>
      ))}
    </div>
  )
}

// The reading by itself, in full: no chips, folds, people or links out. The full-size chart wheel shows it under the
// wheel, so the chart can be read without leaving it (owner 12/24).
// "main" is the sign and the house; "notes" the short facts (strength in the sign, the sky at birth), which the wheel puts
// last so they don't cut the reading in two. Neither: everything.
const houseOf = (p: VPart) => Number(/ in the (\d+)(?:st|nd|rd|th) house$/.exec(p.head)?.[1]) || 0
const isNote = (p: VPart, card: VCard) => !houseOf(p) && p.head !== card.title && (!!p.dig || p.text.split(/\s+/).length < 60)
function readingParts(card: VCard, which?: 'main' | 'notes'): VPart[] {
  const specific = card.parts.filter(p => !isGeneral(p))
  const all = specific.length ? specific : card.parts
  if (!which) return all
  const main = all.filter(p => !isNote(p, card))
  if (!main.length) return which === 'main' ? all : []
  return which === 'main' ? main : all.filter(p => isNote(p, card))
}
function CardReading({ card, view, texts, which }: { card: VCard; view: CelebView; texts?: TextsState; which?: 'main' | 'notes' }) {
  if (view.lazyTexts) {
    return texts?.failed
      ? <p>The reading didn&rsquo;t load. <button type="button" className="tlink" onClick={texts.retry}>Try again</button></p>
      : <p>Loading the reading&hellip;</p>
  }
  return (
    <>
      {readingParts(card, which).map((p, i) => {
        const house = houseOf(p)
        return (
          <div className={`wpart${which === 'notes' ? ' note' : ''}`} key={i}>
            {p.head === card.title ? null : <h4>{house ? <Disc disc={houseDisc(house)} size={34} /> : null}{p.head}</h4>}
            <Paras paras={p.text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)} />
          </div>
        )
      })}
    </>
  )
}

// A closed card keeps only its library links ("Saturn in Aries in other charts") in
// the server HTML, so crawlers can follow them from every celebrity page (audit
// 12/1: no bio linked to the 288 /interpretations pages, all 4 clicks deep). The
// sheet is hidden while closed, so readers see no change; opening it shows CardBody.
function ClosedLinks({ card }: { card: VCard }) {
  const links = card.links ?? card.parts.filter(p => p.more).map(p => p.more!)
  if (!links.length) return null
  return <nav className="sbody" aria-label={`${card.title} in other charts`}>{links.map(m => <Link key={m.href} className="go" href={m.href}>{m.label}</Link>)}</nav>
}

export default function CardSheet({ view, children, texts }: { view: CelebView; children: ReactNode; texts?: TextsState }) {
  const router = useRouter()
  const q = router.query.card
  const current = typeof q === 'string' && view.cards[q] ? q : null
  const depth = useRef(0)
  const [trail, setTrail] = useState<string[]>([])
  const opener = useRef<HTMLElement | null>(null)
  const sheets = useRef<HTMLDivElement>(null)

  const base = () => router.asPath.split('?')[0].split('#')[0]
  const route = useCallback((key: string | null, replace: boolean) => {
    const query = { ...router.query }
    if (key) query.card = key
    else delete query.card
    // A chart made without an account lives at ?chart=mine or ?chart=someone.
    const held = typeof query.chart === 'string' ? `chart=${encodeURIComponent(query.chart)}` : ''
    const qs = [held, key ? `card=${key}` : ''].filter(Boolean).join('&')
    const as = base() + (qs ? `?${qs}` : '')
    const fn = replace ? router.replace : router.push
    fn({ pathname: router.pathname, query }, as, { shallow: true, scroll: false })
  }, [router]) // eslint-disable-line react-hooks/exhaustive-deps

  const api: CardApi = useMemo(() => ({
    has: (k: string) => !!view.cards[k],
    open: (k: string) => {
      if (k === current) return
      if (!current && typeof document !== 'undefined') opener.current = document.activeElement as HTMLElement
      setTrail(t => (current ? [...t, current] : []))
      depth.current += 1
      route(k, false)
    },
    swap: (k: string) => route(k, true),
    title: (k: string) => view.cards[k]?.title ?? '',
    reading: (k: string, which?: 'main' | 'notes') => {
      const card = view.cards[k]
      if (!card || (which === 'notes' && (view.lazyTexts || !readingParts(card, which).length))) return null
      return <CardReading card={card} view={view} texts={texts} which={which} />
    },
  }), [current, route, view, texts])

  const close = useCallback(() => {
    if (depth.current > 0) { const n = depth.current; depth.current = 0; setTrail([]); window.history.go(-n) }
    else { setTrail([]); route(null, true) }
  }, [route])

  // Back to this same page (a card closing). The page's own history entry is not
  // marked shallow, so left alone Next would refetch the page and scroll to the
  // top; go there without either. Any other Back is Next's as usual.
  useEffect(() => {
    const path = (u: string) => u.split('?')[0].split('#')[0]
    router.beforePopState(({ url, as }) => {
      if (path(as) !== path(router.asPath)) return true
      router.replace(url, as, { shallow: true, scroll: false })
      return false
    })
    return () => router.beforePopState(() => true)
  }, [router])

  // Browser Back: one card fewer.
  useEffect(() => {
    const onPop = () => { depth.current = Math.max(0, depth.current - 1); setTrail(t => t.slice(0, -1)) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Count each card once per page load (game plan 2d: panels opened per chart view).
  const counted = useRef(new Set<string>())
  useEffect(() => {
    if (current && !counted.current.has(current)) { counted.current.add(current); countEvent('panel_open') }
  }, [current])

  // Lock the page behind the sheet; focus the title; return focus on close.
  useEffect(() => {
    if (!current) {
      document.body.style.overflow = ''
      if (opener.current && document.contains(opener.current)) opener.current.focus({ preventScroll: true })
      return
    }
    document.body.style.overflow = 'hidden'
    const el = document.getElementById(`card-${current}`)
    if (el) { el.scrollTop = 0; el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }) }
    return () => { document.body.style.overflow = '' }
  }, [current])

  useEffect(() => {
    if (!current) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'Tab') {
        const el = document.getElementById(`card-${current}`)
        // Only stops that can take focus now: fold headers (summary) count; links inside a closed fold
        // have no box and don't. Missing both let Tab walk out into the page behind (review 12/13).
        const f = [...(el?.querySelectorAll<HTMLElement>('a[href], button, summary, input, [tabindex]') ?? [])]
          .filter(x => x.tabIndex >= 0 && x.getClientRects().length > 0 && !x.hasAttribute('disabled')
            && !x.closest('details:not([open]) > :not(summary)'))
        if (!el || !f.length) return
        const first = f[0], last = f[f.length - 1]
        if (!el.contains(document.activeElement)) { e.preventDefault(); first.focus() }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [current, close])

  const prev = trail.length ? view.cards[trail[trail.length - 1]] : null

  return (
    <CardContext.Provider value={api}>
      {children}
      <div className="scrim" hidden={!current} onClick={close} />
      <div ref={sheets}>
        {Object.values(view.cards).map(card => (
          <div key={card.key} id={`card-${card.key}`} className="sheet" role="dialog" aria-modal="true" aria-labelledby={`t-${card.key}`} hidden={card.key !== current}>
            <div className="grab" aria-hidden="true" />
            {card.key === current ? <Switcher card={card} view={view} /> : null}
            <div className="sbar">
              {prev && card.key === current ? (
                <button className="sbtn" onClick={() => window.history.back()}>
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
                  {prev.title}
                </button>
              ) : <span />}
              <button className="sbtn" aria-label="Close" onClick={close}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
            <div className="shead">
              {card.disc.mark
                ? <span className="disc" style={{ width: 52, height: 52, background: GROUP_COLOR[card.disc.mark] }}><GroupMark m={card.disc.mark} size={32} color="#12162E" sw={2.2} /></span>
                : <Disc disc={card.disc} size={52} />}
              <div>
                <h2 id={`t-${card.key}`} tabIndex={-1}>{card.title}</h2>
                {card.badges?.length
                  ? <p className="bd">{card.line ? <span className="ln">{card.line} · </span> : null}{card.badges.join(' · ')}</p>
                  : card.line ? <p>{card.line}</p> : null}
                {card.tags?.length ? <p className="tags">{card.tags.map(t => <span key={t}>{t}</span>)}</p> : null}
              </div>
            </div>
            {/* Every card's reading is in the server HTML again, hidden until opened (owner 12/21, Google test check 1). */}
            <CardBody card={card} view={view} texts={texts} open={card.key === current} />
          </div>
        ))}
      </div>
    </CardContext.Provider>
  )
}
