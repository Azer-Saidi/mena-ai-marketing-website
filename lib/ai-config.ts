/**
 * Demo/fake AI output is disabled by default in every environment. It may be enabled
 * explicitly for local demos with AI_ALLOW_DEMO_FALLBACK=true, but never in production.
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production'
}

/** Whether AI routes may return synthetic demo content instead of real provider output. */
export function isDemoFallbackAllowed(): boolean {
  if (isProduction()) return false
  return process.env.AI_ALLOW_DEMO_FALLBACK === 'true'
}

/** Whether non-AI routes (inbox, calendar) may return in-memory mock data. */
export function isDevMockDataAllowed(): boolean {
  return !isProduction()
}
