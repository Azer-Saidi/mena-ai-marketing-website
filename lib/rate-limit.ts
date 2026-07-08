import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { NextResponse } from 'next/server'
import { RATE_LIMITS, type RateLimitRoute } from '@/lib/rate-limit-config'

export type RateLimitCheckResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfter: number }

const limiterCache = new Map<string, Ratelimit>()

export function isRateLimitConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  )
}

function getLimiter(limit: number, window: string): Ratelimit {
  const cacheKey = `${limit}:${window}`
  const cached = limiterCache.get(cacheKey)
  if (cached) return cached

  const limiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(limit, window as `${number} ${'ms' | 's' | 'm' | 'h' | 'd'}`),
    prefix: 'mena-ai',
  })

  limiterCache.set(cacheKey, limiter)
  return limiter
}

export async function checkRateLimit(
  identifier: string,
  limit: number,
  window: string,
): Promise<RateLimitCheckResult> {
  if (!isRateLimitConfigured()) {
    return { allowed: true, remaining: limit }
  }

  try {
    const { success, remaining, reset } = await getLimiter(limit, window).limit(identifier)

    if (success) {
      return { allowed: true, remaining }
    }

    const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000))
    return { allowed: false, retryAfter }
  } catch (error) {
    console.error('[rate-limit] Upstash check failed:', error)
    // Fail open locally so dev without Redis still works; fail closed in production.
    if (process.env.NODE_ENV !== 'production') {
      return { allowed: true, remaining: limit }
    }
    return { allowed: false, retryAfter: 60 }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown'
  }

  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp.trim()

  return 'unknown'
}

export function rateLimitResponse(retryAfter: number): NextResponse {
  return NextResponse.json(
    { error: 'Too many requests, please wait a moment and try again.' },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    },
  )
}

/** IP-layer limit — run before auth to catch unauthenticated abuse. */
export async function enforceIpRateLimit(
  request: Request,
  route: RateLimitRoute,
): Promise<NextResponse | null> {
  const config = RATE_LIMITS[route]
  const ip = getClientIp(request)
  const result = await checkRateLimit(`ip:${route}:${ip}`, config.ip.limit, config.ip.window)
  if (!result.allowed) {
    return rateLimitResponse(result.retryAfter)
  }
  return null
}

/** Token-layer limit for n8n product sync webhooks (hashed token identifier). */
export async function enforceSyncTokenRateLimit(
  tokenHash: string,
): Promise<NextResponse | null> {
  const config = RATE_LIMITS.productsSync
  const result = await checkRateLimit(
    `token:productsSync:${tokenHash}`,
    config.token.limit,
    config.token.window,
  )
  if (!result.allowed) {
    return rateLimitResponse(result.retryAfter)
  }
  return null
}

/** User-layer limit — run after auth, before quota/AI work. */
export async function enforceUserRateLimit(
  userId: string,
  route: Exclude<RateLimitRoute, 'productsSync'>,
): Promise<NextResponse | null> {
  const config = RATE_LIMITS[route]
  const result = await checkRateLimit(
    `user:${route}:${userId}`,
    config.user.limit,
    config.user.window,
  )
  if (!result.allowed) {
    return rateLimitResponse(result.retryAfter)
  }
  return null
}
