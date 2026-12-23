// A small calendar file (.ics) of all-day events, made in the browser: the "Add to my calendar" button on the
// Saturn return calculator. Works with Apple, Outlook and Google calendars.
export interface DayEvent { at: number; title: string; note: string }

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '')
const DAY = 86400000
const clean = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n')
// The format wants lines of 75 bytes at most; a longer one continues on the next line after a space.
const fold = (line: string) => line.match(/.{1,60}/gu)!.join('\r\n ')

export function calendarFile(events: DayEvent[], uid: string, made = Date.now()): string {
  const stamp = new Date(made).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Birth Chart Library//Saturn return//EN',
    ...events.flatMap(e => [
      'BEGIN:VEVENT', `UID:${uid}-${day(e.at)}@birthchartlibrary.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(e.at)}`, `DTEND;VALUE=DATE:${day(e.at + DAY)}`,
      `SUMMARY:${clean(e.title)}`, `DESCRIPTION:${clean(e.note)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P14D', `DESCRIPTION:${clean(e.title)}`, 'END:VALARM',
      'END:VEVENT',
    ]),
    'END:VCALENDAR', '',
  ].map(l => (l ? fold(l) : l)).join('\r\n')
}

/** Google Calendar's own "new event" page, filled in, for one event. */
export const googleCalendarUrl = (e: DayEvent) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${day(e.at)}/${day(e.at + DAY)}&details=${encodeURIComponent(e.note)}`
