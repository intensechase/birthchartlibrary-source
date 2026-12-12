import { useEffect, useRef } from 'react'
import type { ReadingTeaser as Teaser } from '@/lib/reading/teaser'
import { track } from '@/lib/track'

// The opening of the full reading, under a chart made without an account (owner,
// 11/23): At a glance and the first thing that stands out. The rest is not in
// the page at all; the server never sends it.
const parasOf = (t: string) => t.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)

export default function ReadingTeaser({ t, subject, onSave, saveText }: { t: Teaser; subject: string | null; onSave: () => void; saveText: string }) {
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { track('reading_teaser_seen'); io.disconnect() } }, { rootMargin: '0px 0px -20% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const rest = [
    t.more.feats ? `${t.more.feats} more ${t.more.feats === 1 ? 'thing' : 'things'} that ${t.more.feats === 1 ? 'stands' : 'stand'} out` : null,
    'every planet',
    t.more.houses ? 'all twelve houses' : null,
    'the patterns they make',
  ].filter((x): x is string => !!x)
  // Sits right after "What stands out" (design review #18, 12/10). The old "At a glance" block repeated the
  // Big Three word for word from the top of the page, so it is gone; the reading opens with what is new.
  const hasReading = !!t.pair || !!t.first?.entry
  return (
    <section className="rdg teaser" id="reading" ref={box}>
      {hasReading ? <h2>{subject ? 'The full reading starts here' : 'Your full reading starts here'}</h2> : null}
      {hasReading && subject ? <p className="lede">Every entry is written as if speaking to {subject}, so read “you” as {subject}.</p> : null}
      {t.pair ? (
        <div className="pairx">
          <h3>{t.pair.title}</h3>
          {t.pair.entry.hook && !t.pair.entry.plain ? <p>{t.pair.entry.hook}</p> : null}
          {parasOf(t.pair.entry.text).map((p, i) => <p key={i}>{p}</p>)}
        </div>
      ) : null}
      {t.first?.entry ? (
        <>
          <div className="pairx">
            <h3>{t.first.title}</h3>
            {t.first.entry.hook && !t.first.entry.plain ? <p>{t.first.entry.hook}</p> : null}
            {parasOf(t.first.entry.text).map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </>
      ) : null}
      <div className="mbar">
        <div><b>The rest comes with a free account</b><span>{`${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}`.replace(/^./, c => c.toUpperCase())}, in plain words.</span></div>
        <button type="button" className="btn" onClick={onSave}>{saveText}</button>
      </div>
    </section>
  )
}
