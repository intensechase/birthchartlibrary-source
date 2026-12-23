import { calendarFile, googleCalendarUrl } from '@/lib/calendar'

const e = { at: Date.UTC(2027, 2, 22, 0, 46), title: 'Saturn return, the exact day', note: 'Saturn is back.\nMore: https://birthchartlibrary.com/calculators/saturn-return' }

test('one all-day event with a reminder, commas escaped and no line over 75 bytes', () => {
  const f = calendarFile([e], 'saturn', Date.UTC(2026, 11, 23))
  expect(f).toContain('DTSTART;VALUE=DATE:20270322\r\nDTEND;VALUE=DATE:20270323\r\n')
  expect(f).toContain('SUMMARY:Saturn return\\, the exact day')
  expect(f).toContain('DTSTAMP:20261223T000000Z')
  expect(f.replace(/\r\n /g, '')).toContain('Saturn is back.\\nMore: https://birthchartlibrary.com/calculators/saturn-return')
  for (const l of f.split('\r\n')) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75)
})
test('the Google link carries the same day', () => {
  expect(googleCalendarUrl(e)).toContain('dates=20270322/20270323')
})
