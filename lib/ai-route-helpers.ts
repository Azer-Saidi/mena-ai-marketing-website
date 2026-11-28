import { NextResponse } from 'next/server'
import { ApiErrorCode, apiError } from '@/lib/api-errors'
import { isDemoFallbackAllowed } from '@/lib/ai-config'
import { AiProviderError } from '@/lib/ai-provider-error'

export function handleAiRouteError(error: unknown): NextResponse {
  if (error instanceof AiProviderError) {
    const status =
      error.code === ApiErrorCode.AI_CONFIGURATION_ERROR ||
      error.code === ApiErrorCode.SUPABASE_NOT_CONFIGURED
        ? 503
        : error.code === ApiErrorCode.AI_PROVIDER_RATE_LIMIT
          ? 429
        : 502
    return apiError(error.code, status)
  }
  console.error('[AI route]', error)
  return apiError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE, 502)
}

export function assertAiConfigured(isConfigured: boolean): void {
  if (!isConfigured && !isDemoFallbackAllowed()) {
    throw new AiProviderError(ApiErrorCode.AI_CONFIGURATION_ERROR)
  }
}

export function rejectDemoMode(mode: string): void {
  if (mode === 'demo' && !isDemoFallbackAllowed()) {
    throw new AiProviderError(ApiErrorCode.AI_PROVIDER_UNAVAILABLE)
  }
}
