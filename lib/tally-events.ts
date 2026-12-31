// The names of the daily counts. Apart from lib/tally.ts, which is server only, because /admin/stats needs them in the browser.
//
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
export const TALLY_EVENTS = ['chart_self', 'chart_someone', 'chart_calculator', 'first_chart', 'returned', 'returned_7', 'chart_view', 'library_view', 'panel_open', 'course_signup', 'course_confirmed', 'course_stopped', 'library_open', 'library_crawl'] as const
// library_open and library_crawl: library charts the server sent out, bots and search engines included (the 2,000 a day limit counts the first).
export type TallyEvent = typeof TALLY_EVENTS[number]
