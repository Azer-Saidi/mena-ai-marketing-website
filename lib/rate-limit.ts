import { NextResponse } from 'next/server'
import { rateLimitJson } from '@/lib/api-errors'
import { RATE_LIMITS, type RateLimitRoute } from '@/lib/rate-limit-config'
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/admin'
import { isSupabaseConfigured } from '@/lib/supabase/config'

export type RateLimitCheckResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfter: number; unavailable?: true }

export function isRateLimitConfigured(): boolean {
  return isSupabaseConfigured && isSupabaseAdminConfigured()
}

function windowToSeconds(window: string): number {
  const match = /^(\d+)\s*(ms|s|m|h|d)$/.exec(window)
  if (!match) throw new Error(`Unsupported rate limit window: ${window}`)

  const amount = Number(match[1])
  const unitSeconds = { ms: 0.001, s: 1, m: 60, h: 3600, d: 86400 } as const
  return Math.max(1, Math.ceil(amount * unitSeconds[match[2] as keyof typeof unitSeconds]))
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
    const { data, error } = await createAdminClient().rpc('consume_rate_limit', {
      p_identifier: identifier,
      p_limit: limit,
      p_window_seconds: windowToSeconds(window),
    })

    if (error) throw error
    const result = Array.isArray(data) ? data[0] : data
    if (!result || typeof result.allowed !== 'boolean') {
      throw new Error('Supabase rate limit RPC returned an invalid result.')
    }

    if (result.allowed) {
      return { allowed: true, remaining: Number(result.remaining) }
    }

    const retryAfter = Math.max(1, Math.ceil((Number(result.reset_at) * 1000 - Date.now()) / 1000))
    return { allowed: false, retryAfter }
  } catch (error) {
    console.error('[rate-limit] Supabase check failed:', error)
    // Preserve the production fail-closed behavior when the shared limiter is unavailable.
    if (process.env.NODE_ENV !== 'production') {
      return { allowed: true, remaining: limit }
    }
    return { allowed: false, retryAfter: 60, unavailable: true }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || 'unknown'

  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp.trim()

  return 'unknown'
}

export function rateLimitResponse(retryAfter: number): NextResponse {
  return rateLimitJson(retryAfter)
}

function rateLimitUnavailableResponse(): NextResponse {
  return NextResponse.json(
    {
      error: 'Request protection is temporarily unavailable. Please try again shortly.',
      errorCode: 'GENERIC',
    },
    { status: 503, headers: { 'Retry-After': '60' } },
  )
}

function responseForLimitResult(result: RateLimitCheckResult): NextResponse | null {
  if (result.allowed) return null
  return result.unavailable ? rateLimitUnavailableResponse() : rateLimitResponse(result.retryAfter)
}

/** IP-layer limit — run before auth to catch unauthenticated abuse. */
export async function enforceIpRateLimit(
  request: Request,
  route: RateLimitRoute,
): Promise<NextResponse | null> {
  const config = RATE_LIMITS[route]
  const result = await checkRateLimit(`ip:${route}:${getClientIp(request)}`, config.ip.limit, config.ip.window)
  return responseForLimitResult(result)
}

/** Token-layer limit for product sync webhooks (hashed token identifier). */
export async function enforceSyncTokenRateLimit(tokenHash: string): Promise<NextResponse | null> {
  const config = RATE_LIMITS.productsSync
  const result = await checkRateLimit(
    `token:productsSync:${tokenHash}`,
    config.token.limit,
    config.token.window,
  )
  return responseForLimitResult(result)
}

/** User-layer limit — run after auth, before quota/AI work. */
export async function enforceUserRateLimit(
  userId: string,
  route: RateLimitRoute,
): Promise<NextResponse | null> {
  const config = RATE_LIMITS[route]
  const result = await checkRateLimit(
    `user:${route}:${userId}`,
    config.user.limit,
    config.user.window,
  )
  return responseForLimitResult(result)
}
