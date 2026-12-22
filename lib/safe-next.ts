// A same-site path from a ?next= or ?redirectTo= value, or null. "//host" and
// "/\\host" are other sites to a browser, so both are refused.
export function safeNext(v: unknown): string | null {
  return typeof v === 'string' && /^\/(?![\/\\])/.test(v) && !/[\t\r\n]/.test(v) ? v : null
}

// Where to go after signing in, or null for the reader's own chart. The home page counts as null: the
// Sign in button passes the page it was pressed on, and nobody signs in to see the home page (owner 12/22).
export function afterSignIn(v: unknown): string | null {
  const next = safeNext(v)
  return next && next.split(/[?#]/)[0] !== '/' ? next : null
}
