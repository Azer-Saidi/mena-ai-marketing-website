/**
 * Production AI behavior: demo/fake output is never allowed when NODE_ENV=production,
 * regardless of AI_ALLOW_DEMO_FALLBACK. Dev may opt out with AI_ALLOW_DEMO_FALLBACK=false.
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production'
}

/** Whether AI routes may return synthetic demo content instead of real provider output. */
export function isDemoFallbackAllowed(): boolean {
  if (isProduction()) return false
  return process.env.AI_ALLOW_DEMO_FALLBACK !== 'false'
}

/** Whether non-AI routes (inbox, calendar) may return in-memory mock data. */
export function isDevMockDataAllowed(): boolean {
  return !isProduction()
}
