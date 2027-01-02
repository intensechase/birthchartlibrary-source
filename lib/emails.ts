import * as Sentry from '@sentry/nextjs'
import { env } from './env'
import { emailOffLinks } from './email-off'

const RESEND_API_KEY = env.resendApiKey
const FROM = 'Birth Chart Library <librarian@birthchartlibrary.com>'

async function sendEmail(
  to: string,
  subject: string,
  html: string,
  extraHeaders?: Record<string, string>,
  replyTo?: string,
): Promise<boolean> {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM,
        to,
        subject,
        html,
        ...(extraHeaders ? { headers: extraHeaders } : {}),
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    })
    // A refused send used to vanish (12/13: a reader waited on a reset email with no trace). Report it; never the address.
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 300)
      console.error(`Email send refused: HTTP ${res.status} "${subject}" ${detail}`)
      Sentry.captureMessage(`Email send refused: HTTP ${res.status}`, { level: 'error', tags: { component: 'email', subject }, extra: { detail } })
    }
    return res.ok
  } catch (err) {
    console.error('Failed to send email:', err)
    Sentry.captureException(err, { tags: { component: 'email', subject } })
    return false
  }
}

function emailLayout(body: string, options?: { subtitle?: string; manageUrl?: string }): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #1A202C;">
      <div style="text-align: center; padding: ${options?.subtitle ? '24px' : '32px'} 0; border-bottom: 1px solid #E2E8F0;">
        <h1 style="font-size: 20px; margin: 0; letter-spacing: 2px;">BIRTH CHART LIBRARY</h1>
        ${options?.subtitle ? `<p style="color: #718096; font-size: 13px; margin-top: 4px;">${options.subtitle}</p>` : ''}
      </div>
      ${body}
      <div style="text-align: center; padding: 16px 0; color: #A0AEC0; font-size: 11px;">
        <p>Birth Chart Library · Free to use · Ad supported</p>
        ${options?.manageUrl ? `<p style="margin-top: 4px;"><a href="${options.manageUrl}" style="color: #A0AEC0;">Manage email preferences</a></p>` : ''}
      </div>
    </div>
  `
}

export async function sendWelcomeEmail(email: string) {
  const body = `
    <div style="padding: 32px 0;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">Welcome to the Library</h2>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Your account is ready. Next step: your birth chart.
      </p>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Everything personal on the site starts from it: your daily horoscope, the transits to your chart, and a reading of each placement. It takes about 30 seconds.
      </p>
    </div>
    <div style="text-align: center; padding: 24px 0;">
      <a href="https://birthchartlibrary.com/birth-chart" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Make your birth chart</a>
    </div>
    <div style="padding: 24px 0; border-top: 1px solid #E2E8F0;">
      <p style="color: #718096; font-size: 13px; line-height: 1.6; text-align: center;">
        <strong>What you need:</strong> your birth date, your birth time if you know it, and the city you were born in.
      </p>
    </div>
  `
  await sendEmail(email, 'Welcome to Birth Chart Library', emailLayout(body))
}

export async function sendChartCreatedEmail(email: string, sunSign: string, moonSign: string, risingSign: string | null) {
  const body = `
    <div style="padding: 32px 0; text-align: center;">
      <h2 style="font-size: 22px; margin: 0 0 8px;">Your chart is ready</h2>
      <p style="color: #718096; font-size: 14px; margin: 0 0 24px;">The three signs to know first.</p>
      <div style="background: #F8F9FC; border-radius: 12px; padding: 24px; display: inline-block; text-align: center;">
        <p style="font-size: 15px; margin: 4px 0; color: #2D3748;">☉ Sun in <strong>${sunSign}</strong></p>
        <p style="font-size: 15px; margin: 4px 0; color: #2D3748;">☽ Moon in <strong>${moonSign}</strong></p>
        ${risingSign ? `<p style="font-size: 15px; margin: 4px 0; color: #2D3748;">↑ Rising: <strong>${risingSign}</strong></p>` : ''}
      </div>
    </div>
    <div style="padding: 8px 0 24px;">
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Your chart is saved, with a reading for every planet, house, and aspect. Want to learn to read it yourself? <a href="https://birthchartlibrary.com/start#path" style="color: #1A202C;">Our course</a> starts from the beginning.
      </p>
    </div>
    <div style="text-align: center; padding: 24px 0; border-top: 1px solid #E2E8F0;">
      <a href="https://birthchartlibrary.com/account" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Open your chart</a>
    </div>
  `
  await sendEmail(email, `☉ Your Chart: ${sunSign} Sun, ${moonSign} Moon${risingSign ? `, ${risingSign} rising` : ''}`, emailLayout(body))
}

export async function sendPasswordResetEmail(email: string, resetUrl: string) {
  const body = `
    <div style="padding: 32px 0;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">Reset your password</h2>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Click the link below to choose a new password. This link expires in 1 hour.
      </p>
    </div>
    <div style="text-align: center; padding: 24px 0;">
      <a href="${resetUrl}" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Reset Password</a>
    </div>
    <p style="color: #94A3B8; font-size: 12px; text-align: center; padding-top: 24px; border-top: 1px solid #E2E8F0;">
      If you didn't request this, you can safely ignore this email.
    </p>
  `
  return sendEmail(email, 'Reset your password', emailLayout(body))
}

// Someone asked to reset the password for an address that has no account. The screen never says whether an account
// exists (it is mildly private); this tells only the inbox owner, so a reader who signed up with another address,
// or never finished signing up, gets an answer instead of silence.
export async function sendNoAccountEmail(email: string, appUrl: string) {
  const body = `
    <div style="padding: 32px 0;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">No account uses this email</h2>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Someone asked to reset the Birth Chart Library password for this email address, but no account uses it.
        If it was you, you may have signed up with a different email. Try that one on the reset page, or create a free account with this one.
      </p>
    </div>
    <div style="text-align: center; padding: 8px 0 24px;">
      <a href="${appUrl}/signup" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Create an account</a>
      <p style="margin: 16px 0 0; font-size: 14px;"><a href="${appUrl}/forgot-password" style="color: #4A5568;">Try a different email</a></p>
    </div>
    <p style="color: #94A3B8; font-size: 12px; text-align: center; padding-top: 24px; border-top: 1px solid #E2E8F0;">
      If you didn't ask for this, you can safely ignore this email.
    </p>
  `
  return sendEmail(email, 'About your password reset', emailLayout(body))
}

export async function sendDailyHoroscopeEmail(
  userId: string,
  email: string,
  moonSign: string,
  moonTransit: string,
  reflection: string,
  transitText: string,
  today: string,
): Promise<boolean> {
  const off = emailOffLinks(userId)
  const body = `
    <div style="display:none;max-height:0;overflow:hidden;">\u263D Moon in ${moonSign} today. ${reflection.slice(0, 80)}</div>
    <div style="padding: 24px 0;">
      <h2 style="font-size: 16px; margin: 0 0 8px;">\u263D Moon in ${moonSign}</h2>
      <p style="color: #4A5568; font-size: 14px; line-height: 1.6;">${moonTransit.split('\n\n')[0]}</p>
    </div>
    <div style="padding: 20px; background: #F8F9FC; border-radius: 8px; margin-bottom: 20px;">
      <p style="font-style: italic; color: #4A5568; font-size: 15px; line-height: 1.5; margin: 0;">"${reflection}"</p>
    </div>
    ${transitText ? `
    <div style="padding: 24px 0; border-top: 1px solid #E2E8F0;">
      <h2 style="font-size: 16px; margin: 0 0 8px;">\u2726 Your transit today</h2>
      <p style="color: #4A5568; font-size: 14px; line-height: 1.6;">${transitText}</p>
    </div>
    ` : ''}
    <div style="text-align: center; padding: 24px 0; border-top: 1px solid #E2E8F0;">
      <a href="https://birthchartlibrary.com/daily-horoscope" style="display: inline-block; background: #1A202C; color: #fff; padding: 10px 24px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 600;">See the full horoscope</a>
    </div>
    <p style="color: #A0AEC0; font-size: 11px; text-align: center; padding-top: 8px;">
      <a href="${off.page}" style="color: #A0AEC0;">Stop these emails</a>
    </p>
  `
  return sendEmail(
    email,
    `\u263D Your daily horoscope: Moon in ${moonSign}`,
    emailLayout(body, { subtitle: today, manageUrl: 'https://birthchartlibrary.com/account' }),
    {
      'List-Unsubscribe': `<${off.api}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  )
}

export async function sendEmailVerification(email: string, verifyUrl: string) {
  const body = `
    <div style="padding: 32px 0;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">Verify your email</h2>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Click the link below to verify your email address. This link expires in 24 hours.
      </p>
    </div>
    <div style="text-align: center; padding: 24px 0;">
      <a href="${verifyUrl}" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Verify email</a>
    </div>
    <p style="color: #94A3B8; font-size: 12px; text-align: center; padding-top: 24px; border-top: 1px solid #E2E8F0;">
      If you didn't create this account, you can safely ignore this email.
    </p>
  `
  await sendEmail(email, 'Verify your email for Birth Chart Library', emailLayout(body))
}

export async function sendEmailChangeVerification(newEmail: string, verifyUrl: string) {
  const body = `
    <div style="padding: 32px 0;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">Confirm your new email</h2>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Click the link below to confirm this email address for your account. This link expires in 24 hours.
      </p>
    </div>
    <div style="text-align: center; padding: 24px 0;">
      <a href="${verifyUrl}" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Confirm email</a>
    </div>
    <p style="color: #94A3B8; font-size: 12px; text-align: center; padding-top: 24px; border-top: 1px solid #E2E8F0;">
      If you didn't request this change, you can safely ignore this email.
    </p>
  `
  await sendEmail(newEmail, 'Confirm your new email address', emailLayout(body))
}

/** To the OLD address, after a change went through: the only way its owner finds out if it wasn't them. */
export async function sendEmailChangedNotice(oldEmail: string) {
  await sendEmail(oldEmail, 'Your account email was changed', emailLayout(`
    <div style="padding: 32px 0;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">Your account email was changed</h2>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Your Birth Chart Library account now uses a different email address. If you made this change, there is nothing to do.
      </p>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        If you didn't, write to librarian@birthchartlibrary.com and we'll help you get your account back.
      </p>
    </div>
  `))
}

export async function sendGuestSubscribeConfirmation(email: string, sunSign: string, unsubscribeToken: string) {
  const body = `
    <div style="padding: 32px 0; text-align: center;">
      <h2 style="font-size: 22px; margin: 0 0 8px;">You're subscribed</h2>
      <p style="color: #718096; font-size: 14px; margin: 0 0 24px;">Your first daily horoscope email comes tomorrow.</p>
      <div style="background: #F8F9FC; border-radius: 12px; padding: 20px 32px; display: inline-block;">
        <p style="font-size: 15px; margin: 0; color: #2D3748;">☉ Sun in <strong>${sunSign}</strong></p>
      </div>
    </div>
    <div style="padding: 8px 0 24px;">
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Each one has the day's Moon sign, what astrologers read in it, and a question to think about. Short enough to read with your coffee.
      </p>
      <p style="color: #4A5568; font-size: 15px; line-height: 1.7;">
        Want more than your Sun sign? A free account builds your full birth chart and reads each day's sky against it.
      </p>
    </div>
    <div style="text-align: center; padding: 24px 0; border-top: 1px solid #E2E8F0;">
      <a href="https://birthchartlibrary.com/signup" style="display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;">Make your free chart</a>
    </div>
    <p style="color: #A0AEC0; font-size: 11px; text-align: center; padding-top: 16px;">
      <a href="https://birthchartlibrary.com/api/guest-unsubscribe?token=${unsubscribeToken}" style="color: #A0AEC0;">Unsubscribe</a>
    </p>
  `
  await sendEmail(
    email,
    `☉ You're in: daily horoscope emails start tomorrow`,
    emailLayout(body),
    {
      'List-Unsubscribe': `<https://birthchartlibrary.com/api/guest-unsubscribe?token=${unsubscribeToken}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  )
}

export async function sendGuestDailyHoroscopeEmail(
  email: string,
  moonSign: string,
  moonTransit: string,
  reflection: string,
  unsubscribeToken: string,
  today: string,
  sunSign: string,
  showUpgradeCta: boolean,
): Promise<boolean> {
  const unsubUrl = `https://birthchartlibrary.com/api/guest-unsubscribe?token=${unsubscribeToken}`
  // Sun-sign horoscope pages were retired 2026-11-20; the email's content (the
  // day's Moon and reflection) matches the home page, so the button goes there.
  const todayUrl = 'https://birthchartlibrary.com/'
  const body = `
    <div style="display:none;max-height:0;overflow:hidden;">${sunSign} | Moon in ${moonSign} today. ${reflection.slice(0, 70)}</div>
    <div style="padding: 24px 0;">
      <p style="font-size: 11px; letter-spacing: 1.5px; color: #A0AEC0; text-transform: uppercase; margin: 0 0 12px;">\u2609 ${sunSign}</p>
      <h2 style="font-size: 16px; margin: 0 0 8px;">\u263D Moon in ${moonSign}</h2>
      <p style="color: #4A5568; font-size: 14px; line-height: 1.6;">${moonTransit.split('\n\n')[0]}</p>
    </div>
    <div style="padding: 20px; background: #F8F9FC; border-radius: 8px; margin-bottom: 20px;">
      <p style="font-style: italic; color: #4A5568; font-size: 15px; line-height: 1.5; margin: 0;">"${reflection}"</p>
    </div>
    <div style="text-align: center; padding: 16px 0; border-top: 1px solid #E2E8F0;">
      <a href="${todayUrl}" style="display: inline-block; background: #1A202C; color: #fff; padding: 10px 24px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 600;">Today's sky \u2192</a>
    </div>
    ${showUpgradeCta ? `
    <div style="text-align: center; padding: 16px 0; border-top: 1px solid #E2E8F0;">
      <p style="color: #718096; font-size: 13px; margin: 0 0 10px;">Want the day's sky read against your own birth chart, not just your Sun sign?</p>
      <a href="https://birthchartlibrary.com/signup" style="color: #1A202C; font-size: 13px; font-weight: 600; text-decoration: underline;">Make a free account \u2192</a>
    </div>
    ` : ''}
    <p style="color: #A0AEC0; font-size: 11px; text-align: center; padding-top: 8px; border-top: 1px solid #F7FAFC;">
      <a href="${unsubUrl}" style="color: #A0AEC0;">Unsubscribe</a>
    </p>
  `
  return sendEmail(
    email,
    `${sunSign} | Moon in ${moonSign} | ${today}`,
    emailLayout(body, { subtitle: today }),
    {
      'List-Unsubscribe': `<${unsubUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  )
}

// The address and the message can hold text a visitor typed, so both are escaped.
/** A message from the contact page, to librarian@. Pressing Reply answers the reader. Everything in it comes from the reader, so it's escaped. */
export async function sendContactMessage(m: { name: string; email: string; topic: string; message: string }): Promise<boolean> {
  const html = `
    <div style="font-family: sans-serif; padding: 20px;">
      <p><strong>From:</strong> ${esc(m.name)} (${esc(m.email)})</p>
      <p><strong>About:</strong> ${esc(m.topic)}</p>
      <p style="white-space: pre-wrap; border-top: 1px solid #E2E8F0; padding-top: 16px;">${esc(m.message)}</p>
    </div>
  `
  return sendEmail('librarian@birthchartlibrary.com', `Contact form: ${m.topic}`, html, undefined, m.email)
}

export async function sendErrorAlert(method: string, url: string, message: string) {
  const html = `
    <div style="font-family: sans-serif; padding: 20px;">
      <h2>Unhandled API Error</h2>
      <p><strong>Route:</strong> ${esc(method)} ${esc(url)}</p>
      <p><strong>Error:</strong> ${esc(message.slice(0, 500))}</p>
      <p style="color: #718096; font-size: 12px;">This alert fires at most once per 5 minutes.</p>
    </div>
  `
  await sendEmail(env.adminEmail, `⚠ API Error: ${method} ${url}`, html)
}

// Someone is opening library charts far faster than readers do (lib/library-limits.ts). No visitor details in the email.
export async function sendLibraryAlert(kind: 'visitor' | 'site' | 'crawler' | 'lists', limit: number) {
  const what = kind === 'crawler'
    ? `Search engines reached ${limit} library chart openings in a day, so they were asked to come back later. Readers are unaffected.`
    : kind === 'site'
    ? `The whole site reached ${limit} library chart openings in a day, so those charts are resting until the day is up. The written profiles still work.`
    : kind === 'lists'
    ? `Library names were listed ${limit} times in a day (searches, or pages of a box or a birthday), more than readers normally do. Someone may be copying the list. Library names stay out of that list until the day is up. The written profiles still work.`
    : `One visitor reached ${limit} library charts in a day and was asked to come back later. Everyone else is unaffected.`
  await sendEmail(env.adminEmail, `Library charts: ${kind === 'site' ? 'site-wide' : kind === 'crawler' ? 'search engine' : kind === 'lists' ? 'name list' : 'visitor'} limit reached`, `
    <div style="font-family: sans-serif; padding: 20px;">
      <h2>Library chart limit reached</h2>
      <p>${what}</p>
      <p>The site-wide number is library_settings.daily_limit. Setting library_settings.open_batch to 0 closes these charts.</p>
      <p style="color: #718096; font-size: 12px;">Sent at most once a day.</p>
    </div>
  `)
}

export async function sendAdminAlert(sent: number, failed: number, total: number) {
  const failureRate = total > 0 ? failed / total : 0
  const html = `
    <div style="font-family: sans-serif; padding: 20px;">
      <h2>Daily Email Cron Report</h2>
      <p><strong>Subscribers:</strong> ${total}</p>
      <p><strong>Sent:</strong> ${sent}</p>
      <p><strong>Failed:</strong> ${failed}</p>
      <p><strong>Failure rate:</strong> ${(failureRate * 100).toFixed(1)}%</p>
      <p style="color: #e53e3e; margin-top: 16px;">This alert fired because ${sent === 0 ? 'no emails were sent' : 'the failure rate exceeded 50%'}.</p>
    </div>
  `
  await sendEmail(env.adminEmail, `\u26A0 Daily Email Alert: ${sent} sent, ${failed} failed of ${total}`, html)
}

// ---- The course on /start by email (lib/course.ts sends; twelve lessons since 1/1/2027) ----

const COURSE_P = 'color: #4A5568; font-size: 15px; line-height: 1.7; margin: 0 0 14px;'
const COURSE_BTN = 'display: inline-block; background: #1A202C; color: #fff; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 15px; font-weight: 600;'

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function courseHeaders(unsubApiUrl: string): Record<string, string> {
  return { 'List-Unsubscribe': `<${unsubApiUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
}

export async function sendCourseConfirmEmail(email: string, confirmUrl: string, total: number): Promise<boolean> {
  const body = `
    <div style="padding: 32px 0 8px;">
      <h2 style="font-size: 22px; margin: 0 0 16px; text-align: center;">One click to start</h2>
      <p style="${COURSE_P}">You asked for our course by email: ${total} short lessons, two a week, that teach you to read your own birth chart. Each email is a short note and a link to the lesson.</p>
      <p style="${COURSE_P}">Confirm below and lesson 1 comes right away.</p>
    </div>
    <div style="text-align: center; padding: 8px 0 24px;">
      <a href="${confirmUrl}" style="${COURSE_BTN}">Start the lessons</a>
    </div>
    <p style="color: #94A3B8; font-size: 12px; text-align: center; padding-top: 24px; border-top: 1px solid #E2E8F0;">
      If you did not ask for this, ignore this email and nothing more will be sent.
    </p>
  `
  return sendEmail(email, 'Confirm your astrology lessons', emailLayout(body))
}

export interface CourseLessonEmail {
  n: number
  total: number
  title: string
  url: string
  paras: string[]
  next: { n: number; title: string } | null
  unsubPageUrl: string
  unsubApiUrl: string
}

/** One lesson's email as HTML. Separate from the send, so it can be read before anything goes out. */
export function courseLessonHtml(l: CourseLessonEmail): string {
  const welcome = l.n === 1
    ? `<p style="${COURSE_P}">Welcome to the course. A new lesson comes every three or four days, and each one is four or five short screens.</p>`
    : ''
  const after = l.next
    ? `Next, in three or four days: ${esc(l.next.title)}`
    : `That\u2019s the whole course, and the last of these emails. To keep going, <a href="${env.appUrl.replace(/\/$/, '')}/start#topics" style="color: #1A202C;">pick something to look up</a>.`
  const body = `
    <div style="display:none;max-height:0;overflow:hidden;">${esc(l.paras[0].slice(0, 110))}</div>
    <div style="padding: 28px 0 8px;">
      <p style="color: #718096; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; margin: 0 0 6px;">Lesson ${l.n} of ${l.total}</p>
      <h2 style="font-size: 22px; margin: 0 0 18px;">${esc(l.title)}</h2>
      ${welcome}
      ${l.paras.map(p => `<p style="${COURSE_P}">${esc(p)}</p>`).join('\n      ')}
    </div>
    <div style="text-align: center; padding: 8px 0 24px;">
      <a href="${l.url}" style="${COURSE_BTN}">Start lesson ${l.n}</a>
    </div>
    <p style="color: #718096; font-size: 13px; line-height: 1.6; text-align: center; padding-top: 20px; border-top: 1px solid #E2E8F0;">
      ${after}<br />
      <a href="${l.unsubPageUrl}" style="color: #A0AEC0;">Stop these emails</a>
    </p>
  `
  return emailLayout(body, { subtitle: 'Read your own chart' })
}

export async function sendCourseLessonEmail(email: string, l: CourseLessonEmail): Promise<boolean> {
  return sendEmail(email, `Lesson ${l.n} of ${l.total}: ${l.title}`, courseLessonHtml(l), courseHeaders(l.unsubApiUrl))
}

/** Monday's numbers, to the owner only (lib/weekly-report.ts). Search words come from readers, so everything is escaped. */
export async function sendOwnerWeekly(r: {
  numbers: { label: string; week: number; before: number }[]
  lists: { title: string; rows: { name: string; n: number }[] }[]
  waiting: number
}): Promise<boolean> {
  const n = (x: number) => x.toLocaleString('en-US')
  const row = (a: string, b: string) => `<tr><td style="padding:6px 16px 6px 0;">${a}</td><td style="padding:6px 0;text-align:right;">${b}</td></tr>`
  return sendEmail(env.adminEmail, `Your week at the library: ${n(r.numbers[0]?.week ?? 0)} chart pages viewed`, emailLayout(`
    <div style="padding: 24px;">
      <h2 style="font-size: 18px;">Last week, with the week before in brackets</h2>
      <table style="border-collapse: collapse; width: 100%;">${r.numbers.map(x => row(esc(x.label), `<b>${n(x.week)}</b> (${n(x.before)})`)).join('')}</table>
      ${r.lists.map(l => `<h3 style="font-size: 15px; margin-top: 24px;">${esc(l.title)}</h3>${l.rows.length
        ? `<table style="border-collapse: collapse; width: 100%;">${l.rows.map(x => row(esc(x.name), n(x.n))).join('')}</table>` : '<p>None last week.</p>'}`).join('')}
      <p style="margin-top: 24px;">${r.waiting ? `${n(r.waiting)} waiting on the Requests page.` : 'No requests are waiting.'} Some bots are counted, so read these as a trend.</p>
      <p><a href="${env.appUrl}/admin">Open the front desk</a></p>
    </div>`))
}
