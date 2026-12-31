import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { AdbCredit } from '@/components/AdbCredit'
import { eraLabel, type LibraryBox } from '@/lib/library-boxes'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import { hitHref, libraryPhotoSrc, type SearchHit } from '@/lib/search-hit'
import { track } from '@/lib/track'
import { Face } from './HomePage'

// The library charts in one box, best known first, ten at a time. The choices live in the address (?moon=Scorpio&born=1940), and what was
// loaded is kept for this tab, so the back button returns to the same person in the same list.
type Page = { people: SearchHit[]; more: boolean; eras: string[] }
type Pick = { sun: string; moon: string; born: string }
type Kept = { pick: Pick; page: Page; at: string }
const none: Pick = { sun: '', moon: '', born: '' }
const keptKey = (box: string) => `box:${box}`
const same = (a: Pick, b: Pick) => a.sun === b.sun && a.moon === b.moon && a.born === b.born

function readKeptList(box: string): Kept | null {
  try { return JSON.parse(sessionStorage.getItem(keptKey(box)) ?? 'null') } catch { return null }
}

export default function BoxList({ box, heading }: { box: LibraryBox; heading: string }) {
  const router = useRouter()
  const [pick, setPick] = useState<Pick>(none)
  const [page, setPage] = useState<Page | null>(null)
  const [state, setState] = useState<'busy' | 'err' | null>('busy')
  const asked = useRef(0) // a slow answer to an earlier choice is dropped
  const list = useRef<HTMLDivElement>(null)

  const load = (to: Pick, skip = 0, tries = 1) => {
    const n = ++asked.current
    setState('busy')
    const q = new URLSearchParams({ box: box.key, skip: String(skip) })
    if (to.sun) q.set('sun', to.sun)
    if (to.moon) q.set('moon', to.moon)
    if (to.born) q.set('born', to.born)
    fetch(`/api/search/box?${q}`)
      .then(r => (r.ok ? r.json() as Promise<Page> : Promise.reject(r.status)))
      .then(got => { if (n === asked.current) { setPage(was => (skip && was ? { ...got, people: [...was.people, ...got.people] } : got)); setState(null) } })
      // One quiet second try, except when the answer was "too many".
      .catch(err => { if (n !== asked.current) return; if (tries && err !== 429) setTimeout(() => { if (n === asked.current) load(to, skip, 0) }, 1200); else setState('err') })
  }

  useEffect(() => {
    if (!router.isReady) return
    const text = (v: unknown) => (typeof v === 'string' ? v : '')
    const sign = (v: unknown) => (SIGN_NAMES.includes(text(v) as never) ? text(v) : '')
    const from: Pick = { sun: sign(router.query.sun), moon: sign(router.query.moon), born: text(router.query.born) }
    const kept = router.query.back === '1' ? readKeptList(box.key) : null
    setPick(from)
    if (kept && same(kept.pick, from)) {
      setPage(kept.page); setState(null)
      requestAnimationFrame(() => list.current?.querySelector(`a[href="${CSS.escape(kept.at)}"]`)?.scrollIntoView({ block: 'center' }))
    } else { setPage(null); load(from) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, box.key])

  const address = (p: Pick, back: boolean) => {
    const q = new URLSearchParams(Object.entries({ ...p, back: back ? '1' : '' }).filter(([, v]) => v))
    return window.location.pathname + (q.size ? `?${q}` : '')
  }
  const choose = (change: Partial<Pick>) => {
    const to = { ...pick, ...change }
    setPick(to); load(to)
    window.history.replaceState({ ...window.history.state, as: address(to, false), url: address(to, false) }, '', address(to, false))
    track('box_list', change.sun !== undefined ? 'sun' : change.moon !== undefined ? 'moon' : 'born')
  }
  const leaving = (href: string) => {
    if (!page) return
    try {
      sessionStorage.setItem(keptKey(box.key), JSON.stringify({ pick, page, at: href }))
      window.history.replaceState({ ...window.history.state, as: address(pick, true), url: address(pick, true) }, '', address(pick, true))
    } catch { /* a full or blocked store: the list just starts at the top */ }
  }

  const chosen = [pick.sun && `the Sun in ${pick.sun}`, pick.moon && `the Moon in ${pick.moon}`, pick.born && (pick.born === 'old' ? 'a birthday before 1700' : `a birthday in the ${pick.born}s`)].filter(Boolean).join(' and ')
  return (
    <section className="band boxlist" aria-labelledby="box-h">
      <h2 id="box-h">{heading}</h2>
      <div className="boxpick">
        <label>Sun sign
          <select value={pick.sun} onChange={e => choose({ sun: e.target.value })}>
            <option value="">Any</option>{SIGN_NAMES.map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Moon sign
          <select value={pick.moon} onChange={e => choose({ moon: e.target.value })}>
            <option value="">Any</option>{SIGN_NAMES.map(s => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Born
          <select value={pick.born} onChange={e => choose({ born: e.target.value })}>
            <option value="">Any year</option>{(page?.eras ?? (pick.born ? [pick.born] : [])).map(x => <option key={x} value={x}>{eraLabel(x)}</option>)}
          </select>
        </label>
      </div>
      <p className="note">AA, A, and B rate how sure the birth time is (<Link href="/method">what they mean</Link>). ADB opens the person’s record at Astro-Databank, our source.</p>
      <div className="hsearch" aria-live="polite" aria-busy={state === 'busy'} ref={list}>
        {page?.people.length ? (
          <div className="hits bdaygrid">
            {page.people.map(h => (
              <div className="mwrap" key={hitHref(h)}>
                <Link prefetch={false} href={hitHref(h)} onClick={() => leaving(hitHref(h))}>
                  <Face name={h.name} src={h.photo && libraryPhotoSrc(h.slug)} sign={h.sun_sign ?? undefined} size={40} />
                  <span><b>{h.name}</b><small className="one"><em>{h.job}</em> · {(h.born ?? '').slice(0, 4).replace(/^0+/, '')} · {h.place}</small><small>{h.sun_sign && h.moon_sign ? `${h.sun_sign} Sun, ${h.moon_sign} Moon · ` : ''}<abbr title={`Birth time rated ${h.rating}`}>{h.rating}</abbr></small></span>
                </Link>
                {h.adb ? <AdbCredit url={h.adb} name={h.name} /> : null}
              </div>
            ))}
          </div>
        ) : page && !state ? <p className="none">No {box.people} here with {chosen || 'a chart'} yet.</p> : null}
        {!page && state === 'busy' ? <p className="none">Loading…</p> : null}
        {state === 'err' ? <p className="none">That didn’t work. <button type="button" className="ask" onClick={() => load(pick, page && !page.more ? 0 : page?.people.length ?? 0)}>Try again</button></p> : null}
      </div>
      {page?.more ? <button type="button" className="ask" disabled={state === 'busy'} onClick={() => { track('box_list', 'more'); load(pick, page.people.length) }}>Show 10 more</button>
        : page && page.people.length > 9 ? <p className="note">Looking for someone else? <Link href="/celebrity-birth-charts">Search by name</Link>.</p> : null}
    </section>
  )
}
