// Client-safe: no DB or server imports. "Detriment and fall" for Mercury in Pisces,
// "Rulership and exaltation" for Mercury in Virgo, otherwise the one label (review 12/9).
export const dignityTag = (b: { dignity: string | null; dignity2?: string | null }, labels: Record<string, string>) =>
  b.dignity ? [labels[b.dignity], b.dignity2 ? labels[b.dignity2]?.toLowerCase() : ''].filter(Boolean).join(' and ') : ''
