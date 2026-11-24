/**
 * Per-route fixed-window rate limits. Tune here when adding plan tiers.
 * Monthly quotas remain in usage_logs; these are short-window burst guards.
 */
export const RATE_LIMITS = {
  generatePost: {
    /** Authenticated user — primary limiter */
    user: { limit: 5, window: '1 m' as const },
    /** IP — catches abuse before/with invalid sessions */
    ip: { limit: 30, window: '1 m' as const },
  },
  generateReply: {
    user: { limit: 5, window: '1 m' as const },
    ip: { limit: 30, window: '1 m' as const },
  },
  generateImage: {
    user: { limit: 3, window: '1 m' as const },
    ip: { limit: 15, window: '1 m' as const },
  },
  productsSync: {
    /** Per sync token — prevents abuse if a token leaks */
    token: { limit: 12, window: '1 m' as const },
    /** IP — catches brute-force token guessing */
    ip: { limit: 60, window: '1 m' as const },
    /** Authenticated user — prevents manual API abuse */
    user: { limit: 30, window: '1 m' as const },
  },
  productsRead: {
    /** Product lists are loaded by several dashboard workflows and are read-only. */
    ip: { limit: 240, window: '1 m' as const },
    user: { limit: 120, window: '1 m' as const },
  },
  campaigns: {
    user: { limit: 30, window: '1 m' as const },
    ip: { limit: 60, window: '1 m' as const },
  },
} as const

export type RateLimitRoute = keyof typeof RATE_LIMITS
