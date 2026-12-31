import { useEffect, useState } from 'react'
import { plainError, OFFLINE_MESSAGE } from '@/lib/plain-error'
import { track } from '@/lib/track'

// Under a search that found no one: one tap asks us to add the person (the same list as CelebrityRequestForm).
// Give it key={name}, so a new search starts over.
export default function AskToAdd({ name }: { name: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  // Counted once the reader stops typing, without the name.
  useEffect(() => { const t = setTimeout(() => track('search_miss'), 1500); return () => clearTimeout(t) }, [])
  const ask = async () => {
    setState('busy'); setError(null)
    try {
      const r = await fetch('/api/celebrity-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
      if (r.ok) { setState('sent'); return }
      setError(plainError(r.status, (await r.json().catch(() => ({}))).error))
    } catch { setError(OFFLINE_MESSAGE) }
    setState('idle')
  }
  if (state === 'sent') return <p className="asked" role="status">Thanks. We’ll look into adding {name}.</p>
  return (
    <>
      <button type="button" className="ask" onClick={ask} disabled={state === 'busy'}>Ask us to add “{name}”</button>
      {error ? <p className="asked" role="alert">{error}</p> : null}
    </>
  )
}
