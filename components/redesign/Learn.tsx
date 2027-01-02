import { Fragment, useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import type { VDisc } from '@/lib/redesign/celeb-view'
import type { HomePerson } from '@/lib/redesign/home-view'
import { Disc } from './Disc'
import { Face, PersonCard } from './HomePage'
import { REAL_CHARTS } from '@/lib/real-charts'
import { useRouter } from 'next/router'
import { COURSE_COUNT, courseAt, lessonAt } from '@/lib/learn-path'
import { reviewedOn, longDate } from '@/lib/reviewed'
import { markSeen } from '@/lib/path-progress'
import CourseSignup from './CourseSignup'
import { track } from '@/lib/track'

// Shared pieces for the rebuilt learn pages (Chinese zodiac, compatibility,
// glossary, hubs). Every learn page is built from these so they match by
// construction: one header, one fact tile, one reading column, one person card,
// one "where next" card. Reference look: the celebrity page and /reading.

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((c, i) => (
        <span key={c.label}>
          {i ? <span className="sep" aria-hidden="true">›</span> : null}
          {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
        </span>
      ))}
    </nav>
  )
}

// One disc, or two overlapping (a sign pair).
export function LearnHero({ crumbs, disc, kicker, title, children }: { crumbs?: { label: string; href?: string }[]; disc?: VDisc | VDisc[]; kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="lhero">
      {crumbs ? <Crumbs items={crumbs} /> : null}
      <LessonTag />
      <div className="lhead">
        {Array.isArray(disc)
          ? <span className="discs">{disc.map((d, i) => <Disc key={i} disc={d} size={56} />)}</span>
          : disc ? <Disc disc={disc} size={56} /> : null}
        <div>
          {kicker ? <p className="kicker">{kicker}</p> : null}
          <h1>{title}</h1>
        </div>
      </div>
      {children ? <div className="lead">{children}</div> : null}
      <ReviewedTag />
    </header>
  )
}

export function Facts({ items }: { items: { label: string; value: ReactNode; href?: string }[] }) {
  return (
    <div className="glance lfacts">
      {items.map(t => t.href
        ? <Link key={t.label} href={t.href} className="tile"><small>{t.label}</small><span>{t.value}</span></Link>
        : <div key={t.label} className="tile"><small>{t.label}</small><span>{t.value}</span></div>)}
    </div>
  )
}

// A titled block of reading text. Paragraphs split on blank lines. `mark` puts a small picture above the paragraph that
// has those words in it; with `split`, the paragraph is broken just before those words and the picture goes in the break.
// No words change, and if they're changed in the database, the picture is simply left off.
export type Mark = { at: string; node: ReactNode; split?: boolean }
function marked(text: string, marks: Mark[]): ReactNode {
  const m = marks.find(x => text.includes(x.at))
  if (!m) return <p>{text}</p>
  const rest = marks.filter(x => x !== m), cut = m.split ? text.indexOf(m.at) : 0
  return <>{cut > 0 ? marked(text.slice(0, cut).trim(), rest) : null}{m.node}{marked(text.slice(cut), rest)}</>
}
export function Prose({ id, title, text, mark, children }: { id?: string; title?: string; text?: string; mark?: Mark | Mark[]; children?: ReactNode }) {
  return (
    <section className="lsec" id={id}>
      {title ? <h2>{title}</h2> : null}
      {text ? text.split(/\n\s*\n/).map(t => t.trim()).filter(Boolean).map((t, i) => <Fragment key={i}>{marked(t, mark ? [mark].flat() : [])}</Fragment>) : null}
      {children}
    </section>
  )
}

export function People({ id, title, lede, people, more }: { id?: string; title: string; lede?: string; people: HomePerson[]; more?: { href: string; label: string } }) {
  if (!people.length) return null
  return (
    <section className="lsec" id={id}>
      <div className="bandhead"><h2>{title}</h2>{more ? <Link className="more" href={more.href}>{more.label}</Link> : null}</div>
      {lede ? <p className="lede">{lede}</p> : null}
      <div className="pgrid">{people.map(p => <PersonCard key={p.slug} p={p} />)}</div>
    </section>
  )
}

// Real people as examples on a teaching page, then the reader's own chart.
// Shows nothing on a page that has no set (lib/real-charts.ts).
export function RealCharts({ path, go = true }: { path: string; go?: boolean }) {
  const set = REAL_CHARTS[path]
  if (!set) return null
  return (
    <section className="lsec" id="real" aria-labelledby="real-h">
      <h2 id="real-h">In real charts</h2>
      <p className="lede">{set.lede}</p>
      <ul className="reals">
        {set.people.map(p => (
          <li key={p.slug} className={p.other ? 'duo' : undefined}>
            <span className="rfaces">
              <Face name={p.name} slug={p.slug} sign={p.sign} size={p.other ? 48 : 56} />
              {p.other ? <Face name={p.other.name} slug={p.other.slug} sign={p.other.sign} size={48} /> : null}
            </span>
            <div>
              <h3>{p.other
                ? <Link href={`/celebrity-birth-charts/compare/${p.other.compare}`}>{p.name} and {p.other.name}</Link>
                : <Link href={`/celebrity-birth-charts/${p.slug}`}>{p.name}</Link>}</h3>
              <small>{p.what}</small>
              <p>{p.text}</p>
            </div>
          </li>
        ))}
      </ul>
      {go ? <div className="realgo">
        <Link className="btn" href={set.href ?? '/birth-chart?ref=real-charts'}>{set.button}</Link>
        <Link className="more" href="/celebrity-match">Find who shares your signs</Link>
      </div> : null}
    </section>
  )
}

// Link cards. Also used for lists of couples and articles, with a lede.
export function NextLinks({ id, title = 'Where to go next', lede, links }: { id?: string; title?: string; lede?: string; links: { href: string; title: string; sub?: string }[] }) {
  if (!links.length) return null
  return (
    <section className="lsec" id={id}>
      <h2>{title}</h2>
      {lede ? <p className="lede">{lede}</p> : null}
      <div className="nexts">
        {links.map(l => <Link key={l.href} className="nx" href={l.href}><b>{l.title}</b>{l.sub ? <small>{l.sub}</small> : null}</Link>)}
      </div>
    </section>
  )
}

// A folding card, the same look and chevron as the house and aspect cards on /reading.
export function Fold({ title, sub, disc, open, onToggle, children }: { title: string; sub?: string; disc?: VDisc | VDisc[]; open?: boolean; onToggle?: (open: boolean) => void; children: ReactNode }) {
  return (
    <details className="fold" open={open} onToggle={onToggle ? e => onToggle(e.currentTarget.open) : undefined}>
      <summary>
        {Array.isArray(disc) ? <span className="fdiscs">{disc.map((d, i) => <Disc key={i} disc={d} size={32} />)}</span> : disc ? <Disc disc={disc} size={32} /> : null}
        <span className="ft"><b>{title}</b>{sub ? <small>{sub}</small> : null}</span>
        <svg className="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div className="fb">{children}</div>
    </details>
  )
}

// Small link tiles in a grid (years, signs): a bold label and a quiet line under it.
export function TileGrid({ items }: { items: { href: string; label: string; sub?: string; dot?: string }[] }) {
  return (
    <div className="tgrid">
      {items.map(t => (
        <Link key={t.href} href={t.href}>
          <b>{t.label}</b>
          {t.sub ? <small>{t.dot ? <i style={{ background: t.dot }} aria-hidden="true" /> : null}{t.sub}</small> : null}
        </Link>
      ))}
    </div>
  )
}

/** `small` is the line above the name, when it isn't simply the page before or after. */
interface Way { href: string; label: string; small?: string }
export function PrevNext({ prev, next, onNext }: { prev?: Way | null; next?: Way | null; onNext?: () => void }) {
  return (
    <nav className="pnav" aria-label="Previous and next">
      {prev ? <Link href={prev.href} rel="prev"><small>{prev.small ?? 'Previous'}</small>{prev.label}</Link> : <span />}
      {next ? <Link href={next.href} rel="next" className="nxt" onClick={onNext}><small>{next.small ?? 'Next'}</small>{next.label}</Link> : <span />}
    </nav>
  )
}

// The teaching pages (lib/learn-path.ts). Twelve go with a lesson of the course on /start and say which one; the rest are
// pages to look up, with no number (owner 1/1/2027). Both parts show nothing on any other page.
// "Reviewed <date>" for pages listed in lib/reviewed.ts (only pages actually fact checked that day).
function ReviewedTag() {
  const date = reviewedOn(useRouter().asPath)
  if (!date) return null
  return <p className="reviewed">Reviewed {longDate(date)}. <Link href="/method">How we check</Link></p>
}

export function LessonTag() {
  const path = useRouter().asPath.split(/[?#]/)[0].replace(/\/$/, ''), c = courseAt(path)
  // Remember the page as opened, in this browser only (lib/path-progress.ts; /start shows it).
  useEffect(() => { if (lessonAt(path)) markSeen(path) }, [path])
  return c ? <p className="lesson">Goes with <Link href={c.start}>lesson {c.n} of {COURSE_COUNT}</Link></p> : null
}

export function LessonNav() {
  const path = useRouter().asPath, c = courseAt(path)
  if (!c && !lessonAt(path)) return null
  return (
    <section className="lsec lessonnav" aria-label="The course">
      {c ? <p className="lesson">Goes with lesson {c.n} of {COURSE_COUNT} in <Link href="/start#path">Read your own chart</Link></p> : null}
      {c ? <PrevNext
        prev={{ href: c.start, label: c.title, small: `Lesson ${c.n}` }}
        next={c.next ? { href: c.next.start, label: c.next.title, small: 'Next lesson' } : { href: '/birth-chart?ref=course', label: 'Your own chart', small: 'Now read' }}
        onNext={() => track('lesson_next', undefined, { lesson: c.n })} />
        : <PrevNext prev={{ href: '/start#topics', label: 'All the topics', small: 'Look something up' }} next={{ href: '/start#path', label: 'Start the course', small: 'New to astrology?' }} />}
      <CourseSignup total={COURSE_COUNT} where="lesson" />
    </section>
  )
}

// The foot of a page that belongs to a lesson's page without being one (the five aspects, under the aspects page): back to
// that page, along its side pages, and on to the next lesson after the last of them.
export function LessonBranch({ lesson, title, pages }: { lesson: string; title: string; pages: { href: string; label: string }[] }) {
  const path = useRouter().asPath.split(/[?#]/)[0].replace(/\/$/, ''), c = courseAt(lesson), i = pages.findIndex(p => p.href === path)
  if (!c || i < 0) return null
  return (
    <section className="lsec lessonnav" aria-label="The course">
      <p className="lesson">Goes with <Link href={c.start}>lesson {c.n} of {COURSE_COUNT}</Link></p>
      <PrevNext prev={pages[i - 1] ?? { href: lesson, label: title }} next={pages[i + 1] ?? (c.next ? { href: c.next.start, label: c.next.title, small: 'Next lesson' } : null)} />
    </section>
  )
}

// A lesson written for the path itself (pages/learn/*): header, reading
// column, then the path's Back / Next and a few links. `picture` goes on top; `still` is a
// finished lesson whose pictures sit in the text.
export function LessonPage({ title, lead, picture, still, links, children }: { title: string; lead: ReactNode; picture?: ReactNode; still?: boolean; links?: { href: string; title: string; sub?: string }[]; children: ReactNode }) {
  return (
    <main className="rdp"><div className={picture || still ? 'lrn aspage' : 'lrn'}>
      <LearnHero crumbs={[{ label: 'Learn', href: '/start#path' }, { label: title }]} title={title}>{lead}</LearnHero>
      {picture}
      <article className="art">{children}</article>
      <LessonNav />
      {links ? <NextLinks links={links} /> : null}
    </div></main>
  )
}

// Plain text pages (about, method, privacy, terms, contact). The page body is
// written once; this picks the frame. In the redesign it is the learn header
// plus the article reading column. (`narrow` is left from the old layout and does nothing now.)
export function TextPage({ title, lead, art = true, after, children }: { title: string; lead?: ReactNode; narrow?: boolean; art?: boolean; after?: ReactNode; children: ReactNode }) {
  return (
    <main className="rdp"><div className="lrn">
      <LearnHero title={title}>{lead ? <p>{lead}</p> : null}</LearnHero>
      {art ? <article className="art">{children}</article> : <div className="tp">{children}</div>}
      {after}
    </div></main>
  )
}
