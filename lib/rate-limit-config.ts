/**
 * Per-route rate limits (sliding window). Tune here when adding plan tiers.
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
} as const

export type RateLimitRoute = keyof typeof RATE_LIMITS
