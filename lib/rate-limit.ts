import Redis from 'ioredis'
import * as Sentry from '@sentry/nextjs'

// --- Redis client (singleton, only constructed if REDIS_URL is set) ---
let redis: Redis | null = null

function getRedis(): Redis | null {
  if (!process.env.REDIS_URL) return null
  if (redis) return redis
  try {
    // enableOfflineQueue:false (previously set, alongside lazyConnect:true)
    // rejects any command issued before the socket is fully connected
    // instead of queueing it — and the very first INCR always arrives
    // before that, since connecting is inherently async even without
    // lazyConnect. Every cold client failed its first command with "Stream
    // isn't writeable" and silently fell back to memory, forever, on every
    // deploy. Offline queueing (the default) lets that first command wait
    // for the connection instead of failing outright; maxRetriesPerRequest
    // + connectTimeout still bound how long a genuinely-down Redis takes to
    // fail rather than hanging.
    redis = new Redis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
    })
    redis.on('error', () => { /* suppress — fallback to memory */ })
    return redis
  } catch {
    return null
  }
}

// --- In-memory fallback ---
// Per-instance bucket — not safe across replicas. In multi-instance deploys
// the effective limit is N × maxRequests. Acceptable when Redis is available;
// see fallbackAlert() for visibility when Redis is missing.
const memoryLimits = new Map<string, { count: number; resetAt: number }>()
const PRUNE_INTERVAL = 1000 // prune at most once per 1000 calls
let callsSincePrune = 0

function pruneExpired(now: number) {
  for (const [key, entry] of memoryLimits) {
    if (entry.resetAt < now) memoryLimits.delete(key)
  }
}

function rateLimitMemory(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now()
  if (++callsSincePrune >= PRUNE_INTERVAL) {
    pruneExpired(now)
    callsSincePrune = 0
  }
  const entry = memoryLimits.get(key)
  if (!entry || entry.resetAt < now) {
    memoryLimits.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (entry.count >= maxRequests) return false
  entry.count++
  return true
}

// --- Redis sliding window via INCR + EXPIRE ---
async function rateLimitRedis(client: Redis, key: string, maxRequests: number, windowMs: number): Promise<boolean> {
  const redisKey = `rl:${key}`
  const windowSecs = Math.ceil(windowMs / 1000)
  const count = await client.incr(redisKey)
  if (count === 1) await client.expire(redisKey, windowSecs)
  return count <= maxRequests
}

// Warn once when we fall back to memory in production, so missing/broken
// Redis surfaces in Sentry instead of silently weakening rate limits.
let fallbackAlerted = false
function fallbackAlert(reason: 'missing' | 'error') {
  if (fallbackAlerted) return
  if (process.env.NODE_ENV !== 'production') return
  fallbackAlerted = true
  Sentry.captureMessage(
    `rate-limit: falling back to in-memory bucket (${reason}). Distributed rate limits are not enforced.`,
    'warning'
  )
}

// A reader never waits for a broken Redis: an answer has WAIT_MS, and after a failure Redis is left alone for REST_MS while the
// in-memory count takes over. (Dec 27 to 30, 2026: Redis changed address in a server restart, and every search waited 4 to 8 seconds.)
const WAIT_MS = 300, REST_MS = 30 * 1000
let restUntil = 0

export async function rateLimit(key: string, maxRequests: number, windowMs: number): Promise<boolean> {
  const client = Date.now() < restUntil ? null : getRedis()
  if (client) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const asked = rateLimitRedis(client, key, maxRequests, windowMs)
    asked.catch(() => {}) // it may still fail after we stopped waiting
    try {
      return await Promise.race([asked, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('redis too slow')), WAIT_MS) })])
    } catch {
      restUntil = Date.now() + REST_MS
      fallbackAlert('error')
    } finally { clearTimeout(timer) }
  } else if (process.env.REDIS_URL === undefined) {
    fallbackAlert('missing')
  }
  return rateLimitMemory(key, maxRequests, windowMs)
}

/** How many are used so far, without counting one more (for /admin). Null when Redis can't say. */
export async function rateLimitUsed(key: string): Promise<number | null> {
  const client = Date.now() < restUntil ? null : getRedis()
  if (!client) return null
  let timer: ReturnType<typeof setTimeout> | undefined
  const asked = client.get(`rl:${key}`)
  asked.catch(() => {})
  try {
    return Number(await Promise.race([asked, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('redis too slow')), WAIT_MS) })]) ?? 0)
  } catch { return null } finally { clearTimeout(timer) }
}
