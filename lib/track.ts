import { cookiesDeclined } from '@/lib/cookie-choice'

// The counts the owner asked for (five on 11/23; share_card with the twins share card 12/1;
// compare_clicked and chart_made 'comparison' with the funnel review 12/1; lesson_next with the
// lesson number 12/7, a click, so bots that only load pages don't count; wheel_open = the chart wheel section
// opened, once per page view, and wheel_more = its More points switch turned on, 12/12; wheel_sheet = the full-size
// chart sheet opened, wheel_print = its Print button, wheel_card = a reading opened from the wheel, 12/13 (on the full-size sheet a tapped planet shows its reading, so each tap counts, 12/24); wheel_kite = the
// wheel's Kite switch turned on, 12/13; saturn_return = the Saturn return calculator answered, 12/22; search_miss = a search for a person
// found no one, never what was typed, 12/30; birthday_list = a tap on a birthday page's list: opened, a decade, Same Moon as you, or
// Show 10 more, never which date, decade, or sign, 12/30; course_open = a course lesson opened by a tap on /start, with its number, 1/1/2027 (course_next = one finished); box_list = the same for the lists of musicians, astrologers and so on:
// the Sun, Moon, or Born menu used, or Show 10 more, 12/30), and nothing else:
// no names, no birth details, no chart ids. Declined cookies = no counting.
export type TrackEvent = 'chart_made' | 'reading_teaser_seen' | 'save_pressed' | 'signup_finished' | 'my_chart_opened' | 'share_card' | 'compare_clicked' | 'lesson_next' | 'course_next' | 'course_open' | 'home_birthday' /* a birthday answered on the home page, never the date or the signs, 1/2/2027 */ | 'planet_birthday' /* the same on a one-placement page */ | 'chart_fold' /* a section of a celebrity chart opened on a phone: which section, never whose chart, 1/1/2027 */ | 'wheel_open' | 'wheel_more' | 'wheel_sheet' | 'wheel_print' | 'wheel_card' | 'wheel_kite' | 'saturn_return' | 'search_miss' | 'birthday_list' | 'box_list' | 'match_list' /* Show 10 more on Celebrity twins, never which signs */
export type TrackKind = 'self' | 'someone' | 'comparison' | 'none' | 'shared' | 'downloaded' | 'link_copied' | 'top' | 'bottom' | 'bio' | 'mine-top' | 'mine-bottom' | 'library-top' | 'library-bottom' | 'open' | 'decade' | 'moon' | 'more' | 'born' | 'sun' | 'planets' | 'houses' | 'aspects' | 'details' | 'stands-out'

/** `lesson` is the path lesson number (1 to 47): never a page address or anything about a person. */
export function track(event: TrackEvent, kind?: TrackKind, extra?: { lesson?: number }, tries = 8) {
  if (typeof window === 'undefined' || cookiesDeclined()) return
  const gtag = (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag
  // On a fresh page Analytics loads after the page does: wait a few seconds for it.
  if (!gtag) { if (tries > 0) setTimeout(() => track(event, kind, extra, tries - 1), 600); return }
  // beacon: several of these are followed at once by leaving the page
  gtag('event', event, { ...(kind ? { kind } : {}), ...(extra?.lesson ? { lesson: extra.lesson } : {}), transport_type: 'beacon' })
}
