import type { ApiErrorCode } from '@/lib/api-errors'

/** Thrown when a real AI provider result is required but unavailable. */
export class AiProviderError extends Error {
  readonly code: ApiErrorCode

  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'AiProviderError'
    this.code = code
  }
}
