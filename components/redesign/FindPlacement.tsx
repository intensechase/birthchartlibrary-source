import { useState } from 'react'
import type { CelebView } from '@/lib/redesign/celeb-view'
import { findPlacements } from '@/lib/redesign/find-placement'
import { useCards } from './cards'
import { Disc } from './Disc'

/** On the reader's own chart (owner 12/30): type "Venus" or "7th house" and go straight to that reading. */
export default function FindPlacement({ view }: { view: CelebView }) {
  const [q, setQ] = useState('')
  const cards = useCards()
  const hits = findPlacements(view, q)
  return (
    <form className="findp" role="search" onSubmit={e => { e.preventDefault(); if (hits[0]) cards.open(hits[0].key) }}>
      <label className="field"><span>Find a placement</span>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Venus, 7th house, Leo" autoComplete="off" enterKeyHint="go" />
      </label>
      {hits.length ? (
        <div className="synlist">
          {hits.map(c => (
            <button key={c.key} type="button" onClick={() => cards.open(c.key)}>
              <Disc disc={c.disc} size={34} iconSize={20} /><span><b>{c.title}</b>{c.line ? <small>{c.line}</small> : null}</span>
            </button>
          ))}
        </div>
      ) : q.trim().length > 1 ? <p className="hint" role="status">Nothing by that name in this chart. Try a planet, a sign, or a house.</p> : null}
    </form>
  )
}
