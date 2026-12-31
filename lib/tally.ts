import { query } from '@/lib/db'

// Counts the owner asked for (11/23): strangers who make a chart, and how many
// come back within 30 days. One row per day and event, numbers only.
//   chart_self / chart_someone  a chart made in the chart tool
//   chart_calculator            one of the small calculators
//   first_chart                 that browser's first chart, so it is closest to people
//   returned                    that browser came back on a later day, within 30 days
// The email course (12/7; signups pass Turnstile, so these are people, cookies or not):
//   course_signup               a signup that sent a confirm email
//   course_confirmed            a first confirm (lesson 1 sent)
//   course_stopped              an unsubscribe that took effect
// The app measures (game plan 2d, 12/8): sent from the browser, numbers only, nothing kept on the device.
//   returned_7                  'returned', and it was within 7 days
//   chart_view                  a chart page loaded (celebrity or saved chart), once per load
//   library_view                that chart page was one without a written profile (12/30); it is counted in chart_view too
//   panel_open                  a card opened on a chart page, once per card per load
export const TALLY_EVENTS = ['chart_self', 'chart_someone', 'chart_calculator', 'first_chart', 'returned', 'returned_7', 'chart_view', 'library_view', 'panel_open', 'course_signup', 'course_confirmed', 'course_stopped'] as const
export type TallyEvent = typeof TALLY_EVENTS[number]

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
