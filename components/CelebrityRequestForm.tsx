'use client'

import { useEffect, useState } from 'react'
import { plainError, OFFLINE_MESSAGE } from '@/lib/plain-error'
import { countEvent } from '@/lib/been-here'

// initialName: what the reader searched for, on an empty search (design review #27, 12/10).
export default function CelebrityRequestForm({ initialName = '' }: { initialName?: string }) {
  const [name, setName] = useState(initialName)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // An empty search on /search, once the reader stops typing (the search boxes do the same in AskToAdd).
  useEffect(() => { if (!initialName) return; const t = setTimeout(() => countEvent('miss', initialName), 1500); return () => clearTimeout(t) }, [initialName])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setError(null)
    try {
      const res = await fetch('/api/celebrity-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(plainError(res.status, data.error))
      } else {
        setSubmitted(true)
      }
    } catch {
      setError(OFFLINE_MESSAGE)
    }
  }

  const box = 'rounded-2xl bg-[var(--band)] px-5 sm:px-7 py-6 text-slate-800 dark:text-slate-100'

  if (submitted) {
    return (
      <div className={box} role="status">
        <p>Thanks! We&apos;ll look into adding <strong>{name}</strong> to the library.</p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={box}>
      <label htmlFor="celeb-request" className="block font-black text-[19px] mb-1">Can&apos;t find who you&apos;re looking for?</label>
      <p className="mb-4">Tell us who, and we&apos;ll look into adding them.</p>
      <div className="flex flex-wrap gap-2.5 max-w-xl">
        <input
          id="celeb-request"
          value={name}
          onChange={e => setName(e.target.value)}
          className="input flex-[1_1_220px] min-w-0"
          placeholder="Celebrity name"
          required
        />
        <button type="submit" className="btn-primary px-6 shrink-0">Request</button>
      </div>
      {error && <p className="text-red-700 dark:text-red-300 text-sm mt-2">{error}</p>}
    </form>
  )
}
