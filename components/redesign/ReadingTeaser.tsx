import { useEffect, useRef } from 'react'
import type { ReadingTeaser as Teaser } from '@/lib/reading/teaser'
import { track } from '@/lib/track'
import Paras from './Paras'
import { titleOf } from './MinePage'

// The opening of the full reading, under a chart made without an account (owner,
// 11/23): the first thing that stands out. Every other text is on this page too, in
// the cards, so the end points down the page and not to sign-up (owner 12/26).
const parasOf = (t: string) => t.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)

export default function ReadingTeaser({ t, subject }: { t: Teaser; subject: string | null }) {
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { track('reading_teaser_seen'); io.disconnect() } }, { rootMargin: '0px 0px -20% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // Sits right after "What stands out" (design review #18, 12/10). The old "At a glance" block repeated the
  // Big Three word for word from the top of the page, so it is gone; the reading opens with what is new.
  const hasReading = !!t.pair || !!t.first?.entry
  return (
    <section className="rdg teaser" id="reading" ref={box}>
      {hasReading ? <h2>Start here</h2> : null}
      {hasReading && subject ? <p className="lede">Every entry is written as if speaking to {subject}, so read “you” as {subject}.</p> : null}
      {t.pair ? (
        <div className="pairx">
          <h3>{t.pair.title}</h3>
          {t.pair.entry.hook && !t.pair.entry.plain ? <p>{t.pair.entry.hook}</p> : null}
          <Paras paras={parasOf(t.pair.entry.text)} />
        </div>
      ) : null}
      {t.first?.entry ? (
        <>
          <div className="pairx">
            <h3>{t.first.title}</h3>
            {t.first.entry.hook && !t.first.entry.plain ? <p>{t.first.entry.hook}</p> : null}
            <Paras paras={parasOf(t.first.entry.text)} />
          </div>
        </>
      ) : null}
      <div className="mbar">
        <div><b>The rest of {titleOf(subject).whose} reading is on this page</b><span>Tap any {t.more.houses ? 'planet, house, or aspect' : 'planet or aspect'} to read it. No account needed.</span></div>
        <a className="btn" href="#planets">Go to {subject ? 'the' : 'your'} planets</a>
      </div>
    </section>
  )
}
