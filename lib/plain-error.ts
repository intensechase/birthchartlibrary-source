// What a reader sees when a request fails (design review #20, 12/10).
// Server messages written for readers (under-age, wrong password, rate limit) pass through.
// The bare technical words the API layer sends (403 from the same-site check or the bot check, 500, 405...)
// never reach the screen: they become one plain sentence that says what to do.

const RAW = new Set([
  'forbidden', 'unauthorized', 'internal server error', 'method not allowed', 'missing required fields',
  'invalid birth date', 'invalid coordinates', 'challenge verification failed', 'invalid id', 'bad request',
  'not found', 'something went wrong',
])

export const RELOAD_MESSAGE = 'That didn’t go through. Reload the page and try again.'
export const LATER_MESSAGE = 'That didn’t work on our end. Try again in a moment.'
export const OFFLINE_MESSAGE = 'No connection. Check your internet and try again.'

export function plainError(status: number, serverMessage?: unknown): string {
  const msg = typeof serverMessage === 'string' ? serverMessage.trim() : ''
  if (msg && !RAW.has(msg.toLowerCase().replace(/[.!…]+$/, ''))) return msg
  if (status === 401 || status === 403) return RELOAD_MESSAGE
  if (status === 400) return 'Something in the form didn’t look right. Check the details and try again.'
  if (status === 429) return 'Too many tries for now. Wait a while and try again.'
  return LATER_MESSAGE
}

// Read a failed response safely: a proxy error page is HTML, not JSON, and must not look like "no connection".
export async function errorFrom(res: Response): Promise<string> {
  let body: { error?: unknown } | null = null
  try { body = await res.json() } catch { body = null }
  return plainError(res.status, body?.error)
}
