import { useEffect, useRef, useState, type KeyboardEvent as Key, type MouseEvent } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { COURSE, ELEMENTS, MEANING, MODES, PLAIN_THREE, POINTS, THREE_SIGNS, coursePic, doneKey, monthAlt, moonSign, readHash, signAtTime, signBoth, signColor, signMid, signSays, slideAlt, stepHash, sunSays, type Pic, type Point } from '@/lib/course-steps'
import { BORN, clockAt } from '@/lib/day-sky'
import { LAST as MONTH, dateAt } from '@/lib/moon-month'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import { CARDS, GROUPS } from '@/lib/start-page'
import { Disc } from './Disc'
import { getSeen, markSeen } from '@/lib/path-progress'
import { track } from '@/lib/track'

// The top of /start (owner yes 1/1/2027): a calm start page, and its lessons, one idea per screen over the page.
// The screen you're on is the address's #lesson.step, so Back and a refresh work, and search engines see only /start.
const Picture = ({ pic, big, onPoint, onSign, onPart }: { pic: Pic; big?: boolean; onPoint?: (p: Point) => void; onSign?: (i: number) => void; onPart?: (id: string) => void }) => {
  const box = useRef<HTMLDivElement>(null)
  const part = (e: { target: EventTarget }) => (e.target as Element).closest('[data-part]')?.getAttribute('data-part')
  const sign = (e: { target: EventTarget }) => (e.target as Element).closest('[data-sign]')?.getAttribute('data-sign')
  // A new picture replaces the sign that was chosen, so a keyboard reader is put back on it.
  const key = (e: Key) => {
    const s = sign(e), p = part(e); if ((!s && !p) || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault(); if (p) onPart?.(p); else onSign?.(+s!)
    setTimeout(() => box.current?.querySelector<SVGElement>(p ? `[data-part="${p}"]` : `[data-sign="${s}"]`)?.focus(), 0)
  }
  const tap = (e: MouseEvent) => { const p = (e.target as Element).closest('[data-point]')?.getAttribute('data-point'); if (p) onPoint?.(p as Point); else { const s = sign(e), q = part(e); if (q) onPart?.(q); else if (s) onSign?.(+s) } }
  return <div ref={box} className={`crpic${big ? ' big' : ''}${onPoint ? ' tap' : ''}`} onKeyDown={onSign || onPart ? key : undefined} onClick={onPoint || onSign || onPart ? tap : undefined} dangerouslySetInnerHTML={{ __html: coursePic(pic) }} />
}

function Lesson({ lesson, step, go, finish }: { lesson: number; step: number; go: (l: number, s: number) => void; finish: (l: number) => void }) {
  const L = COURSE[lesson], steps = L.steps!, S = steps[step], last = step === steps.length - 1
  const [answer, setAnswer] = useState<number | null>(null)
  const [point, setPoint] = useState<Point | null>(null)
  const [sign, setSign] = useState<number | null>(null)
  const [part, setPart] = useState<string | null>(null)
  const [time, setTime] = useState(BORN)
  const [day, setDay] = useState(0)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { title.current?.focus({ preventScroll: true }) }, [])

  const kinds = S.do === 'element' ? ELEMENTS : S.do === 'mode' ? MODES : null, kind = kinds && answer !== null ? kinds[answer] : null
  const pick = S.picks && answer !== null ? S.picks[answer] : null, house = S.pic.touch === 'house'
  const pic: Pic = pick ? { ...S.pic, ...pick.pic, alt: `${pick.lead ?? ''} ${pick.say}`.trim() } : part ? { ...S.pic, light: house ? { houses: true, house: +part } : { planets: [part] } } : S.do === 'sun' ? { ...S.pic, at: time, alt: `${clockAt(time)}: ${sunSays(time)}.` } : kind ? { ...S.pic, lit: kind.signs, mid: [kind.name, kind.does, kind.color], alt: kind.say } : S.do === 'sign' && sign !== null ? { ...S.pic, ...signMid(sign) } : S.do === 'slide' ? { ...S.pic, at: time, alt: slideAlt(time) } : S.do === 'month' ? { ...S.pic, day, alt: monthAlt(day) } : S.do === 'three' && point ? { ...S.pic, hot: point } : S.ask?.hot && answer !== null ? { ...S.pic, hot: S.ask.hot } : S.find && sign === S.find.right ? { ...S.pic, lit: [...S.pic.lit ?? [], sign] } : S.find && sign !== null ? { ...S.pic, aim: S.find.point } : S.pic
  const rising = signAtTime(time), moon = moonSign(day), next = COURSE[lesson + 1]
  return (
    <div className="crmain">
      <Picture pic={pic} big={!S.ask && !kinds && !S.picks && (!S.do || S.do === 'sign')} onPoint={S.do === 'three' || S.find ? p => { setPoint(p); setSign(null) } : undefined} onSign={S.find || S.do === 'sign' ? setSign : undefined} onPart={S.parts ? setPart : undefined} />
      <div className="crtxt">
        <h2 ref={title} tabIndex={-1}>{S.h}</h2>
        {S.do === 'slide' ? (
          <div>
            <div className="crclock"><b>{clockAt(time)}</b><span><b style={{ color: signColor(rising) }}>{rising}</b> rising</span></div>
            <input type="range" min={0} max={47} value={time} onChange={e => setTime(+e.target.value)} aria-label="Time of day" aria-valuetext={slideAlt(time)} />
          </div>
        ) : null}
        {S.do === 'sun' ? (
          <div>
            <div className="crclock"><b>{clockAt(time)}</b><span>{sunSays(time)}</span></div>
            <input type="range" min={0} max={47} value={time} onChange={e => setTime(+e.target.value)} aria-label="Time of day" aria-valuetext={`${clockAt(time)}, ${sunSays(time)}`} />
          </div>
        ) : null}
        {S.do === 'month' ? (
          <div>
            <div className="crclock"><b>{dateAt(day)}</b><span>Moon in <b style={{ color: signColor(moon) }}>{moon}</b></span></div>
            <input type="range" min={0} max={MONTH} step={0.25} value={day} onChange={e => setDay(+e.target.value)} aria-label="Day of the month" aria-valuetext={monthAlt(day)} />
          </div>
        ) : null}
        {S.p ? <p>{S.p}</p> : null}
        {S.ask ? (
          <>
            <div className="cropts">{S.ask.options.map((o, i) => <button key={o} type="button" aria-pressed={answer === i} className={i === S.ask!.right ? 'right' : undefined} onClick={() => setAnswer(i)}>{o}</button>)}</div>
            <p className="crsay" aria-live="polite">{answer === null ? null : answer === S.ask.right ? <><b>{S.ask.yes[0]}</b> {S.ask.yes[1]}</> : S.ask.no}</p>
          </>
        ) : null}
        {S.find ? <p className="crsay" aria-live="polite">{sign === S.find.right ? <><b>{S.find.yes[0]}</b> {S.find.yes[1]}</> : sign !== null ? `That\u2019s ${SIGN_NAMES[sign]}. ${S.find.how}` : point ? `That\u2019s the ${point === 'rising' ? 'rising point' : MEANING[point][0]}. Now tap the symbol on the edge.` : null}</p> : null}
        {S.parts ? <p className="crsay" aria-live="polite">{part ? <><b>{S.parts[part][0]}</b> {S.parts[part][1]}</> : null}</p> : null}
        {S.picks ? (
          <>
            <div className="cropts">{S.picks.map((x, i) => <button key={x.name} type="button" aria-pressed={answer === i} onClick={() => setAnswer(i)}>{x.name}</button>)}</div>
            <p className="crsay" aria-live="polite">{pick ? <>{pick.lead ? <b>{pick.lead}</b> : null} {pick.say}</> : null}</p>
          </>
        ) : null}
        {kinds ? (
          <>
            <div className="cropts">{kinds.map((x, i) => <button key={x.name} type="button" aria-pressed={answer === i} onClick={() => setAnswer(i)}>{x.name}</button>)}</div>
            <p className="crsay" aria-live="polite">{kind?.say}</p>
          </>
        ) : null}
        {S.do === 'sign' ? <p className="crsay" aria-live="polite">{sign === null ? null : <><b style={{ color: signColor(SIGN_NAMES[sign]) }}>{signBoth(sign)}.</b> {signSays(sign)}</>}</p> : null}
        {S.do === 'three' ? (
          <>
            <div className="cropts">{POINTS.map(p => <button key={p} type="button" aria-pressed={point === p} onClick={() => setPoint(p)}>{MEANING[p][0]}</button>)}</div>
            <p className="crsay" aria-live="polite">{point ? `The ${point === 'rising' ? 'rising sign' : MEANING[point][0]} is ${MEANING[point][1]}.` : null}</p>
          </>
        ) : null}
        {S.do === 'chart' ? <Link className="btn soft" href="/birth-chart?ref=course">Make my chart</Link> : null}
        {last ? <p className="crmore">Want more? <Link href={L.href}>Read the full page</Link></p> : null}
      </div>
      <div className="crnav">
        {step ? <button type="button" className="btn soft back" onClick={() => go(lesson, step - 1)}>Back</button> : null}
        <button type="button" className="btn" onClick={() => last ? finish(lesson) : go(lesson, step + 1)}>{!last ? 'Next' : next?.steps ? `Next: ${next.title}` : 'Finish'}</button>
      </div>
    </div>
  )
}

export default function Course() {
  const router = useRouter()
  const [at, setAt] = useState<[number, number] | null>(null)
  const [seen, setSeen] = useState<Set<string>>(new Set())
  const box = useRef<HTMLDivElement>(null), start = useRef<HTMLButtonElement>(null), opened = useRef(false)
  // The hash and the progress are read after the page loads, so its HTML is the same for everyone.
  useEffect(() => {
    const read = () => { setAt(readHash(window.location.hash)); setSeen(getSeen()) }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [router.asPath])

  // The browser's own history, not router.push: that one reloads several small files on every tap, and a fast reader
  // could reach the site's traffic limit (50 in 10 seconds). Back still works: it fires hashchange.
  const show = (path: string) => {
    window.history.pushState({ ...window.history.state, as: path, url: path }, '', path)
    setAt(readHash(window.location.hash)); setSeen(getSeen())
  }
  const go = (l: number, s: number) => {
    if (s === 0 && at?.[0] !== l) track('course_open', undefined, { lesson: l + 1 })
    show(`/start#${stepHash(l, s)}`)
  }
  const close = () => show('/start')
  const finish = (l: number) => {
    markSeen(doneKey(l)); track('course_next', undefined, { lesson: l + 1 })
    if (COURSE[l + 1]?.steps) go(l + 1, 0); else close()
  }

  const open = at !== null
  useEffect(() => {
    if (!open) { if (opened.current) start.current?.focus({ preventScroll: true }); return }
    opened.current = true
    const html = document.documentElement, was = html.style.overflow
    html.style.overflow = 'hidden'
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { close(); return }
      if (e.key !== 'Tab' || !box.current) return
      const all = [...box.current.querySelectorAll<HTMLElement>('a[href], button, input')], first = all[0], end = all[all.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus() } else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', key)
    return () => { html.style.overflow = was; document.removeEventListener('keydown', key) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const done = COURSE.map((_, i) => seen.has(doneKey(i))), firstLeft = done.indexOf(false), count = firstLeft < 0 ? COURSE.length : firstLeft
  const next = COURSE[count]
  return (
    <>
      <section className="crhome">
        <Picture pic={count < 2 ? PLAIN_THREE : THREE_SIGNS} big />
        <div>
          <h1>Read your own chart</h1>
          <p>{!count ? 'Twelve short lessons. No experience needed.' : next ? `You\u2019ve done ${count} of ${COURSE.length}.` : 'That\u2019s all twelve. Yours is next.'}</p>
          {!next ? <Link className="btn" href="/birth-chart?ref=course">Open my chart</Link>
            : <button ref={start} type="button" className="btn" onClick={() => go(count, 0)}>{count ? `Next: ${next.title}` : 'Start'}</button>}
        </div>
      </section>
      <div className="crgroups" id="path">
        {GROUPS.map(g => (
          <section key={g.title} className="lsec doors">
            <h2>{g.title}</h2>
            <ol>{COURSE.slice(g.from, g.to).map((l, k) => {
              const i = g.from + k, c = CARDS[i]
              // A real link to the full page, for search engines and new tabs; a plain tap opens the short lesson.
              return (
                <li key={l.href}>
                  <Link href={l.href} className={`door${done[i] ? ' done' : ''}`} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(i, 0) }}>
                    {done[i] ? <Disc disc={{ color: '#9EE2B5', text: '\u2713' }} size={44} /> : c.face ? <img src={`/api/img/${c.face}`} alt="" width={44} height={44} loading="lazy" /> : <Disc disc={c.disc!} size={44} iconSize={24} />}
                    <span><b>{i + 1}. {l.title}</b><small>{c.sub}</small></span>
                    {done[i] ? <span className="sr-only">Done</span> : null}
                  </Link>
                </li>
              )
            })}
              {g.to === COURSE.length ? <li><Link href="/birth-chart?ref=course" className="door"><Disc disc={{ color: '#C3CBFF', icon: 'kite' }} size={44} iconSize={24} /><span><b>Now read yours</b><small>Make or open your own chart</small></span></Link></li> : null}
            </ol>
          </section>
        ))}
      </div>
      {at ? (
        <div className="crs" role="dialog" aria-modal="true" aria-label={`Lesson ${at[0] + 1}: ${COURSE[at[0]].title}`} ref={box}>
          <div className="crin">
            <div className="crtop">
              <button type="button" onClick={close} aria-label="Close the lesson">{'\u00d7'}</button>
              <div role="img" aria-label={`Screen ${at[1] + 1} of ${COURSE[at[0]].steps!.length}`}>{COURSE[at[0]].steps!.map((s, i) => <i key={s.h} className={i <= at[1] ? 'on' : undefined} />)}</div>
              <span>{at[0] + 1} of {COURSE.length}</span>
            </div>
            <Lesson key={at.join('.')} lesson={at[0]} step={at[1]} go={go} finish={finish} />
          </div>
        </div>
      ) : null}
    </>
  )
}
