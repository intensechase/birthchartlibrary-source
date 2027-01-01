import { useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ELEMENT_OF, GROUP_COLOR, SIGN_NAMES } from '@/lib/redesign/astro'
import { Glyph } from './SkyParts'

// The quiz lessons 12, 34, and 47 share (1/1/2027): one question at a time, wrong answers explain themselves, no score.
// Each lesson brings its own questions and draws its own picture from where the reader is.
export interface Asked {
  ask: string; hint?: string; picks: string[]; right: number
  title: string; why: string; miss: Record<number, string>
  /** The miss is a full answer by itself, so it isn't introduced with "Not Leo." */
  whole?: boolean
}
type Place = { i: number; done: boolean }

/** `onMove` runs just before the reader goes from one place to the next. */
export function useQuiz(asks: Asked[], onMove?: (from: Place, to: Place) => void) {
  const [i, setI] = useState(0), [missed, setMissed] = useState<number[]>([]), [done, setDone] = useState(false)
  const head = useRef<HTMLParagraphElement>(null), next = useRef<HTMLButtonElement>(null)
  const over = i === asks.length
  const pick = (n: number) => {
    if (n !== asks[i].right) { setMissed(m => m.includes(n) ? m : [...m, n]); return }
    onMove?.({ i, done }, { i, done: true })
    setDone(true); setTimeout(() => next.current?.focus({ preventScroll: true }))
  }
  const go = (n: number) => {
    onMove?.({ i, done }, { i: n, done: false })
    setI(n); setMissed([]); setDone(false); setTimeout(() => head.current?.focus({ preventScroll: true }))
  }
  return { asks, i, over, done, missed, answered: done || over, pick, go, head, next, at: Math.min(i, asks.length - 1) }
}

/** `go` is the button at the end: the reader's own chart, unless the lesson has a better next step. */
export function PracticeQuiz({ quiz, end, go: then = { href: '/birth-chart', label: 'Make my chart' }, className = '', children }: { quiz: ReturnType<typeof useQuiz>; end: string; go?: { href: string; label: string }; className?: string; children: ReactNode }) {
  const { asks, i, over, done, missed, pick, go, head, next, at } = quiz, q = asks[at], last = missed[missed.length - 1]
  return (
    <section className={`dsky mrsky pbsky ${className}`.trim()} aria-label="Practice questions">
      <div className="mrctl">
        <div className="pbdots"><span>{over ? 'Finished' : `${i + 1} of ${asks.length}`}</span>{asks.map((_, n) => <i key={n} className={n < i || (n === i && done) ? 'on' : n === i ? 'now' : undefined} />)}</div>
        <p className="pbask" ref={head} tabIndex={-1}>{over ? 'That\u2019s all seven.' : q.ask}</p>
      </div>
      <div className="srcap">
        {over ? (
          <><p>{end}</p><div className="pbend"><Link className="btn" href={then.href}>{then.label}</Link><button type="button" className="more" onClick={() => go(0)}>Start over</button></div></>
        ) : done ? null : (
          <div className="pbpicks" role="group" aria-label="Answers">{q.picks.map((p, n) => <button key={p} type="button" aria-disabled={missed.includes(n)} className={missed.includes(n) ? 'no' : undefined} onClick={() => pick(n)}>{p}</button>)}</div>
        )}
        {over ? null : (
          <div aria-live="polite">{done
            ? <><b>{q.title}</b><p>{q.why}</p></>
            : <p className="pbhint">{last === undefined ? q.hint ?? 'Tap an answer.' : `${q.whole ? '' : `Not ${q.picks[last]}. `}${q.miss[last]}`}</p>}</div>
        )}
        {done && !over ? <button type="button" className="btn pbnext" ref={next} onClick={() => go(i + 1)}>{i + 1 === asks.length ? 'Finish' : 'Next'}</button> : null}
      </div>
      {children}
      <details className="pbkey"><summary>Show me the twelve symbols</summary>
        <ul>{SIGN_NAMES.map(n => <li key={n}><svg viewBox="0 0 24 24" aria-hidden="true"><Glyph id={n} x={12} y={12} s={24} color={GROUP_COLOR[ELEMENT_OF[n]]} /></svg>{n}</li>)}</ul>
      </details>
    </section>
  )
}
