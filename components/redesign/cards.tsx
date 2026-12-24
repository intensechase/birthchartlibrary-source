import { createContext, useContext, type CSSProperties, type ReactNode, type MouseEvent } from 'react'

// Cards open from anywhere on the page. Each card has its own link (?card=moon,
// build list), so the links work as plain links too; with JavaScript they open
// the card in place and add one step to history, so the phone's Back closes it.
export interface CardApi { open: (key: string) => void; swap: (key: string) => void; has: (key: string) => boolean
  /** The card's reading by itself, for showing in place (the full-size chart wheel, owner 12/24). */
  reading: (key: string, which?: 'main' | 'notes') => ReactNode; title: (key: string) => string }
export const CardContext = createContext<CardApi>({ open: () => {}, swap: () => {}, has: () => false, reading: () => null, title: () => '' })
export const useCards = () => useContext(CardContext)

interface Props { card: string; swap?: boolean; className?: string; label?: string; current?: boolean; style?: CSSProperties; children: ReactNode }

export function CardLink({ card, swap, className, label, current, style, children }: Props) {
  const api = useCards()
  if (!api.has(card)) return <span className={className} style={style}>{children}</span>
  const go = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    if (current) return
    if (swap) api.swap(card)
    else api.open(card)
  }
  return (
    <a href={`?card=${card}`} rel="nofollow" className={className} style={style} aria-label={label} aria-current={current ? 'true' : undefined} onClick={go}>
      {children}
    </a>
  )
}
