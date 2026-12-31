import { query } from '@/lib/db'
import type { TallyEvent } from '@/lib/tally-events'

export type { TallyEvent } // what each count means: lib/tally-events.ts

// Never fails the request it is counting.
export async function tally(...events: TallyEvent[]): Promise<void> {
  // The local dev server reaches the live DB through the tunnel: never count local runs (12/9 design review).
  if (process.env.NODE_ENV === 'development') return
  try {
    for (const event of events) {
      await query(
        `INSERT INTO daily_counts (day, event, n) VALUES ((now() AT TIME ZONE 'America/Boise')::date, $1, 1)
         ON CONFLICT (day, event) DO UPDATE SET n = daily_counts.n + 1`, [event])
    }
  } catch (e) {
    console.error('tally', e instanceof Error ? e.message : e)
  }
}
